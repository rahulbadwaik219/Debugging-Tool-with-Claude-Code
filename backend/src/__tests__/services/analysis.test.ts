import {
  buildUserMessage,
  parseAnalysisResponse,
  AnalysisParseError,
} from "../../services/analysis";
import type { AnalysisResult } from "../../types";

/** A minimal valid AnalysisResult used across multiple tests. */
const VALID_RESULT: AnalysisResult = {
  summary: "Code has a syntax error",
  language_detected: "python",
  overall_quality: "poor",
  issues: [],
  optimized_code: "",
  improvements: [],
};

// ---------------------------------------------------------------------------
// buildUserMessage
// ---------------------------------------------------------------------------

describe("buildUserMessage", () => {
  it("includes the language name in the output", () => {
    expect(buildUserMessage("x = 1", "python", true)).toContain("python");
  });

  it("wraps the code in a fenced code block", () => {
    const msg = buildUserMessage("x = 1", "python", true);
    expect(msg).toContain("```python\nx = 1\n```");
  });

  it("requests optimized_code when includeOptimized is true", () => {
    const msg = buildUserMessage("x = 1", "python", true);
    expect(msg).toContain("optimized");
  });

  it("requests empty optimized_code when includeOptimized is false", () => {
    const msg = buildUserMessage("x = 1", "python", false);
    expect(msg).toContain("empty string");
  });

  it("returns a non-empty string", () => {
    expect(buildUserMessage("x", "python", true).length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// parseAnalysisResponse
// ---------------------------------------------------------------------------

describe("parseAnalysisResponse", () => {
  it("parses a valid JSON string into an AnalysisResult", () => {
    const result = parseAnalysisResponse(JSON.stringify(VALID_RESULT));
    expect(result.summary).toBe("Code has a syntax error");
    expect(result.overall_quality).toBe("poor");
    expect(result.issues).toEqual([]);
  });

  it('strips a leading "```json" code fence', () => {
    const fenced = "```json\n" + JSON.stringify(VALID_RESULT) + "\n```";
    expect(() => parseAnalysisResponse(fenced)).not.toThrow();
    expect(parseAnalysisResponse(fenced).summary).toBe(VALID_RESULT.summary);
  });

  it('strips a leading "```" code fence', () => {
    const fenced = "```\n" + JSON.stringify(VALID_RESULT) + "\n```";
    expect(() => parseAnalysisResponse(fenced)).not.toThrow();
  });

  it("accepts all three valid quality values", () => {
    for (const q of ["good", "fair", "poor"] as const) {
      const result = parseAnalysisResponse(
        JSON.stringify({ ...VALID_RESULT, overall_quality: q })
      );
      expect(result.overall_quality).toBe(q);
    }
  });

  it("preserves the issues array when present", () => {
    const withIssues = {
      ...VALID_RESULT,
      issues: [
        {
          id: 1,
          type: "syntax",
          severity: "error",
          line_start: 1,
          line_end: 1,
          title: "Missing colon",
          description: "...",
          fix_code: "...",
          explanation: "...",
        },
      ],
    };
    const result = parseAnalysisResponse(JSON.stringify(withIssues));
    expect(result.issues).toHaveLength(1);
  });

  it("throws AnalysisParseError for non-JSON input", () => {
    expect(() => parseAnalysisResponse("not json at all")).toThrow(
      AnalysisParseError
    );
  });

  it("throws AnalysisParseError for an empty string", () => {
    expect(() => parseAnalysisResponse("")).toThrow(AnalysisParseError);
  });

  it("throws AnalysisParseError when required fields are missing", () => {
    expect(() => parseAnalysisResponse('{"foo":"bar"}')).toThrow(
      AnalysisParseError
    );
  });

  it("throws AnalysisParseError when overall_quality is an invalid value", () => {
    const invalid = { ...VALID_RESULT, overall_quality: "excellent" };
    expect(() => parseAnalysisResponse(JSON.stringify(invalid))).toThrow(
      AnalysisParseError
    );
  });

  it("attaches rawResponse to the thrown AnalysisParseError", () => {
    const raw = "this is not json";
    try {
      parseAnalysisResponse(raw);
      fail("expected AnalysisParseError to be thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(AnalysisParseError);
      expect((err as AnalysisParseError).rawResponse).toBe(raw);
    }
  });

  it("throws when issues is not an array", () => {
    const bad = { ...VALID_RESULT, issues: "not-an-array" };
    expect(() => parseAnalysisResponse(JSON.stringify(bad))).toThrow(
      AnalysisParseError
    );
  });
});
