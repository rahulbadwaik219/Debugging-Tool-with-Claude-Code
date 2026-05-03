import { validateAnalyzeRequest, ValidationError } from "../validation";
import { MAX_CODE_LENGTH } from "../constants";

describe("validateAnalyzeRequest", () => {
  const valid = { code: "const x = 1;", language: "javascript" };

  it("returns a valid AnalyzeRequest for correct input", () => {
    const result = validateAnalyzeRequest(valid);
    expect(result.code).toBe("const x = 1;");
    expect(result.language).toBe("javascript");
    expect(result.includeOptimized).toBe(true);
  });

  it("normalises language to lowercase and trims whitespace", () => {
    const result = validateAnalyzeRequest({ code: "x = 1", language: "  Python  " });
    expect(result.language).toBe("python");
  });

  it("defaults includeOptimized to true when omitted", () => {
    expect(validateAnalyzeRequest(valid).includeOptimized).toBe(true);
  });

  it("sets includeOptimized to false when explicitly provided as false", () => {
    const result = validateAnalyzeRequest({ ...valid, includeOptimized: false });
    expect(result.includeOptimized).toBe(false);
  });

  it("treats includeOptimized: true as true", () => {
    const result = validateAnalyzeRequest({ ...valid, includeOptimized: true });
    expect(result.includeOptimized).toBe(true);
  });

  // --- Precondition violations ---

  it("throws ValidationError when body is null", () => {
    expect(() => validateAnalyzeRequest(null)).toThrow(ValidationError);
  });

  it("throws ValidationError when body is a primitive", () => {
    expect(() => validateAnalyzeRequest("string")).toThrow(ValidationError);
  });

  it("throws ValidationError when code is missing", () => {
    expect(() => validateAnalyzeRequest({ language: "python" })).toThrow(
      ValidationError
    );
  });

  it("throws ValidationError when code is an empty string", () => {
    expect(() =>
      validateAnalyzeRequest({ code: "", language: "python" })
    ).toThrow(ValidationError);
  });

  it("throws ValidationError when code is only whitespace", () => {
    expect(() =>
      validateAnalyzeRequest({ code: "   \n\t  ", language: "python" })
    ).toThrow(ValidationError);
  });

  it("throws ValidationError when code is a number instead of a string", () => {
    expect(() =>
      validateAnalyzeRequest({ code: 42, language: "python" })
    ).toThrow(ValidationError);
  });

  it("throws ValidationError when code exceeds MAX_CODE_LENGTH", () => {
    const longCode = "x".repeat(MAX_CODE_LENGTH + 1);
    expect(() =>
      validateAnalyzeRequest({ code: longCode, language: "python" })
    ).toThrow(ValidationError);
  });

  it("accepts code exactly at MAX_CODE_LENGTH", () => {
    const maxCode = "x".repeat(MAX_CODE_LENGTH);
    expect(() =>
      validateAnalyzeRequest({ code: maxCode, language: "python" })
    ).not.toThrow();
  });

  it("throws ValidationError when language is missing", () => {
    expect(() => validateAnalyzeRequest({ code: "x = 1" })).toThrow(
      ValidationError
    );
  });

  it("throws ValidationError when language is an empty string", () => {
    expect(() =>
      validateAnalyzeRequest({ code: "x = 1", language: "" })
    ).toThrow(ValidationError);
  });

  it("attaches the correct field name to the error", () => {
    try {
      validateAnalyzeRequest({ language: "python" });
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as ValidationError).field).toBe("code");
    }
  });
});
