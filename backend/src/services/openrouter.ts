/**
 * OpenRouter API client — handles streaming chat completions.
 *
 * OpenRouter exposes an OpenAI-compatible endpoint.  Responses are delivered
 * as Server-Sent Events where each `data:` line carries a JSON chunk
 * and the stream terminates with the sentinel `data: [DONE]`.
 */

import { OPENROUTER_API_URL, MAX_RESPONSE_TOKENS } from "../constants";
import type { ChatMessage } from "../types";

/**
 * Thrown when the OpenRouter API returns a non-2xx HTTP status.
 *
 * Carries the raw `statusCode` so callers can distinguish rate-limit (429)
 * errors from authentication failures (401) and server errors (5xx).
 */
export class OpenRouterError extends Error {
  constructor(
    /** The HTTP status code returned by OpenRouter. */
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "OpenRouterError";
  }
}

/** Parameters for a single streaming completion request. */
export interface StreamCompletionParams {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
}

/**
 * Streams a chat completion from OpenRouter, invoking `onChunk` for every
 * incremental text fragment as it arrives.
 *
 * Preconditions:
 *   - `params.apiKey` is non-empty.
 *   - `params.messages` contains at least one message.
 *
 * Postcondition: `onChunk` has been called zero or more times with the
 *   non-empty text fragments that make up the complete model reply.
 *   The function resolves only after the stream is fully consumed.
 *
 * @param params - API key, model identifier, and conversation messages.
 * @param onChunk - Callback invoked with each incremental text fragment.
 * @throws {OpenRouterError} when the API returns a non-2xx response.
 * @throws {Error} on network-level failures (DNS, timeout, etc.).
 */
export async function streamCompletion(
  params: StreamCompletionParams,
  onChunk: (text: string) => void
): Promise<void> {
  const response = await fetch(OPENROUTER_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.apiKey}`,
      // OpenRouter uses these headers for rate-limit grouping and dashboards
      "HTTP-Referer": "http://localhost:5173",
      "X-Title": "Code Debugging Tool",
    },
    body: JSON.stringify({
      model: params.model,
      messages: params.messages,
      stream: true,
      max_tokens: MAX_RESPONSE_TOKENS,
    }),
  });

  if (!response.ok || !response.body) {
    const errorBody = await response.text().catch(() => "Unknown error");
    throw new OpenRouterError(
      response.status,
      `API error ${response.status}: ${errorBody}`
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  // Buffer for incomplete lines that span chunk boundaries
  let lineBuffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    lineBuffer += decoder.decode(value, { stream: true });
    const lines = lineBuffer.split("\n");
    // The last element may be an incomplete line — carry it forward
    lineBuffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;

      const payload = line.slice(6).trim();
      // OpenAI streaming format signals the end of the stream with this sentinel
      if (payload === "[DONE]") continue;

      try {
        const chunk = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const text = chunk.choices?.[0]?.delta?.content ?? "";
        if (text) onChunk(text);
      } catch {
        // Skip malformed chunks — partial JSON at buffer boundaries is expected
      }
    }
  }
}
