/**
 * Backend API client.
 *
 * Provides a single function, {@link analyzeCode}, that sends a code snippet
 * to the backend and streams the response back via Server-Sent Events (SSE).
 * Each SSE event type maps to a callback so callers can update UI state
 * incrementally rather than waiting for the full response.
 */

import type { AnalysisResult } from "../types/analysis";

/** Base URL of the Express backend. */
const BASE = "http://localhost:3001";

/**
 * Callbacks invoked as SSE events arrive from the backend.
 *
 * Every callback is optional — omit any you don't need.
 */
export interface AnalyzeCallbacks {
  /** Fired once with a progress message when the analysis begins. */
  onStatus?: (msg: string) => void;
  /** Fired for each incremental text token emitted by the model. */
  onToken?: (text: string) => void;
  /** Fired once with the fully parsed {@link AnalysisResult} on success. */
  onResult?: (result: AnalysisResult) => void;
  /** Fired with a human-readable message string on any error. */
  onError?: (msg: string) => void;
}

/**
 * Sends a code analysis request to the backend and streams the response.
 *
 * Preconditions:
 *   - `code` is non-empty.
 *   - `language` is a non-empty string matching a supported language.
 *
 * The function reads the SSE stream produced by `POST /api/analyze` and
 * dispatches each event to the matching callback.
 *
 * @param code - Source code to analyse.
 * @param language - Programming language label (e.g. "python").
 * @param callbacks - Event handlers for the different SSE event types.
 */
export async function analyzeCode(
  code: string,
  language: string,
  callbacks: AnalyzeCallbacks
): Promise<void> {
  const res = await fetch(`${BASE}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, language, includeOptimized: true }),
  });

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "Unknown error");
    callbacks.onError?.(`Server error: ${text}`);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  // Buffer for incomplete lines that span chunk boundaries
  let buf = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    // The last element may be an incomplete line — carry it forward
    buf = lines.pop() ?? "";

    // Track the current event name across adjacent `event:` / `data:` lines
    let currentEvent = "";
    for (const line of lines) {
      if (line.startsWith("event: ")) {
        currentEvent = line.slice(7).trim();
      } else if (line.startsWith("data: ")) {
        const raw = line.slice(6);
        try {
          const payload = JSON.parse(raw) as Record<string, unknown>;
          if (currentEvent === "status")
            callbacks.onStatus?.(payload.message as string);
          else if (currentEvent === "token")
            callbacks.onToken?.(payload.text as string);
          else if (currentEvent === "result")
            callbacks.onResult?.(payload as AnalysisResult);
          else if (currentEvent === "error")
            callbacks.onError?.(payload.message as string);
        } catch {
          // Skip malformed lines — partial JSON at chunk boundaries is expected
        }
      }
    }
  }
}
