/**
 * Request validation — the Design-by-Contract boundary for incoming HTTP data.
 *
 * All data arriving from the network is untrusted. Every exported function in
 * this module enforces a clear precondition set and throws {@link ValidationError}
 * with a field name and human-readable message when a precondition is violated.
 *
 * Callers can rely on the postcondition that, if no error is thrown, the
 * returned value is fully typed and safe to use without further null-checks.
 */

import { MAX_CODE_LENGTH } from "./constants";
import type { AnalyzeRequest } from "./types";

/**
 * Thrown when an incoming request body fails a precondition check.
 *
 * Carries a `field` property so the HTTP handler can include it in the 400
 * response body, making it easy for API clients to know what to fix.
 */
export class ValidationError extends Error {
  constructor(
    /** Name of the request field that failed validation. */
    public readonly field: string,
    message: string
  ) {
    super(message);
    this.name = "ValidationError";
  }
}

/**
 * Validates and normalises the raw body of a POST /api/analyze request.
 *
 * Preconditions (any violation throws {@link ValidationError}):
 *   1. `body` is a non-null object.
 *   2. `body.code` is a non-empty string after trimming whitespace.
 *   3. `body.code.length` ≤ {@link MAX_CODE_LENGTH}.
 *   4. `body.language` is a non-empty string.
 *
 * Postcondition: the returned {@link AnalyzeRequest} has all fields populated;
 *   `language` is lower-cased and trimmed; `includeOptimized` defaults to true.
 *
 * @param body - Raw `req.body` from Express (typed as `unknown` to enforce validation).
 * @returns A validated, normalised {@link AnalyzeRequest}.
 * @throws {ValidationError} on any precondition failure.
 */
export function validateAnalyzeRequest(body: unknown): AnalyzeRequest {
  if (typeof body !== "object" || body === null) {
    throw new ValidationError("body", "Request body must be a JSON object");
  }

  const raw = body as Record<string, unknown>;

  if (typeof raw.code !== "string" || !raw.code.trim()) {
    throw new ValidationError("code", "code must be a non-empty string");
  }

  if (raw.code.length > MAX_CODE_LENGTH) {
    throw new ValidationError(
      "code",
      `code exceeds the maximum length of ${MAX_CODE_LENGTH} characters`
    );
  }

  if (typeof raw.language !== "string" || !raw.language.trim()) {
    throw new ValidationError(
      "language",
      "language must be a non-empty string"
    );
  }

  return {
    code: raw.code,
    language: raw.language.trim().toLowerCase(),
    // Default to true — optimised output is almost always useful
    includeOptimized: raw.includeOptimized !== false,
  };
}
