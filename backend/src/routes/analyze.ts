/**
 * Analysis route — POST /api/analyze.
 *
 * Accepts a code snippet, streams incremental tokens back to the client via
 * Server-Sent Events (SSE), and finally emits a structured `result` event
 * containing the full {@link AnalysisResult}.
 *
 * The route factory receives the application config through dependency
 * injection so it can be instantiated with a test config in unit tests without
 * touching environment variables or starting a real server.
 */

import { Router, Request, Response } from "express";
import type { AppConfig } from "../config";
import { SYSTEM_PROMPT } from "../constants";
import { validateAnalyzeRequest, ValidationError } from "../validation";
import { streamCompletion, OpenRouterError } from "../services/openrouter";
import {
  buildUserMessage,
  parseAnalysisResponse,
  AnalysisParseError,
} from "../services/analysis";

/**
 * Creates the `/api/analyze` router with injected application config.
 *
 * @param config - Application configuration (API key, model, etc.).
 * @returns A configured Express {@link Router}.
 */
export function createAnalyzeRouter(config: AppConfig): Router {
  const router = Router();

  /**
   * POST /api/analyze
   *
   * **Request body** (JSON):
   * ```json
   * { "code": "...", "language": "python", "includeOptimized": true }
   * ```
   *
   * **Response**: `text/event-stream` (SSE) with the following event types:
   * | Event    | Payload                        | Description                         |
   * |----------|--------------------------------|-------------------------------------|
   * | `status` | `{ message: string }`          | Initial progress message            |
   * | `token`  | `{ text: string }`             | Incremental model output            |
   * | `result` | `AnalysisResult`               | Final parsed analysis on success    |
   * | `error`  | `{ message: string }`          | Error detail on any failure         |
   *
   * **HTTP status codes**:
   * - `400` — request body fails validation (response is JSON, not SSE).
   * - `200` — SSE stream opened; individual failures are reported via `error` events.
   */
  router.post("/analyze", async (req: Request, res: Response) => {
    // --- Precondition: validate the request body before touching the network ---
    let validated;
    try {
      validated = validateAnalyzeRequest(req.body);
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(400).json({ error: err.message, field: err.field });
      } else {
        res.status(400).json({ error: "Invalid request body" });
      }
      return;
    }

    // --- Open the SSE stream ---
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    /** Writes a typed SSE event to the response stream. */
    const sendEvent = (event: string, data: unknown): void => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    sendEvent("status", { message: `Analyzing code with ${config.model}…` });

    try {
      const userMessage = buildUserMessage(
        validated.code,
        validated.language,
        validated.includeOptimized
      );

      // Accumulate the full model response while forwarding tokens to the client
      let accumulated = "";

      await streamCompletion(
        {
          apiKey: config.apiKey,
          model: config.model,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: userMessage },
          ],
        },
        (text) => {
          accumulated += text;
          sendEvent("token", { text });
        }
      );

      // --- Postcondition: parse the accumulated response into a typed result ---
      const result = parseAnalysisResponse(accumulated);
      sendEvent("result", result);
    } catch (err) {
      // Map domain errors to descriptive SSE error events
      if (err instanceof OpenRouterError) {
        sendEvent("error", { message: err.message });
      } else if (err instanceof AnalysisParseError) {
        sendEvent("error", {
          message: "Failed to parse analysis result",
          raw: err.rawResponse,
        });
      } else {
        const message = err instanceof Error ? err.message : "Unknown error";
        sendEvent("error", { message });
      }
    } finally {
      // Always close the stream so the client doesn't hang waiting for more data
      res.end();
    }
  });

  return router;
}
