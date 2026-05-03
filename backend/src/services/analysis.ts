/**
 * Analysis domain logic — pure functions with no side effects.
 *
 * Keeping these functions side-effect-free makes them straightforward to unit
 * test: given the same inputs they always produce the same output, and they
 * never reach out to the network or mutate global state.
 */

import type { AnalysisResult, Quality } from "../types";

/**
 * Thrown when the model's raw response cannot be parsed into an
 * {@link AnalysisResult}.  The original text is attached so callers can
 * forward it to the client for debugging.
 */
export class AnalysisParseError extends Error {
  constructor(
    message: string,
    /** The raw text that failed to parse. */
    public readonly rawResponse: string
  ) {
    super(message);
    this.name = "AnalysisParseError";
  }
}

/**
 * Builds the user-turn message sent to the model for each analysis request.
 *
 * The message wraps the code in a fenced code block so the model can
 * distinguish it from surrounding prose, and appends an instruction that
 * controls whether an optimised code variant is requested.
 *
 * @param code - Source code to analyse (assumed non-empty).
 * @param language - Programming language label (e.g. "python").
 * @param includeOptimized - Whether to request a fully optimised version.
 * @returns A formatted prompt string ready to be sent as a `user` message.
 */
export function buildUserMessage(
  code: string,
  language: string,
  includeOptimized: boolean
): string {
  const optimizationInstruction = includeOptimized
    ? "Include the full optimized version in the optimized_code field."
    : "Set optimized_code to an empty string.";

  return (
    `Please analyze the following ${language} code:\n\n` +
    `\`\`\`${language}\n${code}\n\`\`\`\n\n` +
    optimizationInstruction
  );
}

/** Valid quality values — used by the schema type-guard. */
const VALID_QUALITIES: Quality[] = ["good", "fair", "poor"];

/**
 * Type guard that checks whether an unknown value conforms to
 * {@link AnalysisResult} at runtime.
 *
 * Only checks the fields that are strictly required for the UI to render
 * correctly. Extra fields from the model are tolerated.
 */
function isAnalysisResult(value: unknown): value is AnalysisResult {
  if (typeof value !== "object" || value === null) return false;

  const r = value as Record<string, unknown>;

  return (
    typeof r.summary === "string" &&
    typeof r.language_detected === "string" &&
    VALID_QUALITIES.includes(r.overall_quality as Quality) &&
    Array.isArray(r.issues) &&
    Array.isArray(r.improvements) &&
    typeof r.optimized_code === "string"
  );
}

/**
 * Parses the model's accumulated text output into a typed {@link AnalysisResult}.
 *
 * Some models wrap their JSON in markdown code fences despite being instructed
 * not to; this function strips those fences before attempting to parse.
 *
 * Precondition: `rawText` is the complete, non-truncated model response.
 *
 * Postcondition: if no error is thrown, the returned object is a valid
 *   {@link AnalysisResult} that the UI can render without further checks.
 *
 * @param rawText - Accumulated token stream text from the model.
 * @returns A validated {@link AnalysisResult}.
 * @throws {AnalysisParseError} when `rawText` is not valid JSON or does not
 *   match the expected schema shape.
 */
export function parseAnalysisResponse(rawText: string): AnalysisResult {
  // Strip any markdown code fences the model may have added
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    throw new AnalysisParseError(
      `Model response is not valid JSON: ${(err as Error).message}`,
      rawText
    );
  }

  if (!isAnalysisResult(parsed)) {
    throw new AnalysisParseError(
      "Model response does not match the expected AnalysisResult schema",
      rawText
    );
  }

  return parsed;
}
