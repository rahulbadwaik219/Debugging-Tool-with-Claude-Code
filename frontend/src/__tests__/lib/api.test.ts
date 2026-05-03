import { vi, describe, it, expect, beforeEach } from "vitest";
import { analyzeCode } from "../../lib/api";
import type { AnalysisResult } from "../../types/analysis";

/** Builds a mock fetch Response that streams SSE events. */
function makeSseResponse(
  events: Array<{ event: string; data: unknown }>
): Response {
  const encoder = new TextEncoder();
  let body = "";
  for (const { event, data } of events) {
    body += `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  }

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(body));
      controller.close();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
  });
}

/** Minimal valid AnalysisResult for use in test assertions. */
const FAKE_RESULT: AnalysisResult = {
  summary: "No issues",
  language_detected: "python",
  overall_quality: "good",
  issues: [],
  optimized_code: "",
  improvements: [],
};

describe("analyzeCode", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("calls the correct backend endpoint", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(makeSseResponse([]));

    await analyzeCode("x = 1", "python", {});

    expect(fetchSpy).toHaveBeenCalledWith(
      "http://localhost:3001/api/analyze",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("sends code, language, and includeOptimized in the request body", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(makeSseResponse([]));

    await analyzeCode("const x = 1;", "javascript", {});

    const [, options] = fetchSpy.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(options.body as string) as Record<string, unknown>;
    expect(body.code).toBe("const x = 1;");
    expect(body.language).toBe("javascript");
    expect(body.includeOptimized).toBe(true);
  });

  it("invokes onStatus when a status event arrives", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      makeSseResponse([{ event: "status", data: { message: "Analyzing…" } }])
    );

    const onStatus = vi.fn();
    await analyzeCode("x = 1", "python", { onStatus });

    expect(onStatus).toHaveBeenCalledWith("Analyzing…");
  });

  it("invokes onToken for each token event", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      makeSseResponse([
        { event: "token", data: { text: "hello" } },
        { event: "token", data: { text: " world" } },
      ])
    );

    const tokens: string[] = [];
    await analyzeCode("x = 1", "python", { onToken: (t) => tokens.push(t) });

    expect(tokens).toEqual(["hello", " world"]);
  });

  it("invokes onResult with the parsed AnalysisResult", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      makeSseResponse([{ event: "result", data: FAKE_RESULT }])
    );

    const onResult = vi.fn();
    await analyzeCode("x = 1", "python", { onResult });

    expect(onResult).toHaveBeenCalledWith(FAKE_RESULT);
  });

  it("invokes onError when an error event arrives", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      makeSseResponse([{ event: "error", data: { message: "Rate limited" } }])
    );

    const onError = vi.fn();
    await analyzeCode("x = 1", "python", { onError });

    expect(onError).toHaveBeenCalledWith("Rate limited");
  });

  it("invokes onError when the server returns a non-ok HTTP status", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response("Internal Server Error", { status: 500 })
    );

    const onError = vi.fn();
    await analyzeCode("x = 1", "python", { onError });

    expect(onError).toHaveBeenCalled();
    expect((onError.mock.calls[0][0] as string)).toContain("Server error");
  });

  it("invokes onError when the response has no body", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(null, { status: 500 })
    );

    const onError = vi.fn();
    await analyzeCode("x = 1", "python", { onError });

    expect(onError).toHaveBeenCalled();
  });

  it("falls back to 'Unknown error' when res.text() rejects", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: false,
      status: 500,
      body: null,
      text: vi.fn().mockRejectedValue(new Error("body read failed")),
    } as unknown as Response);

    const onError = vi.fn();
    await analyzeCode("x = 1", "python", { onError });
    expect(onError).toHaveBeenCalledWith(
      expect.stringContaining("Server error")
    );
  });

  it("does not throw when no callbacks are provided", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      makeSseResponse([
        { event: "status", data: { message: "ok" } },
        { event: "result", data: FAKE_RESULT },
      ])
    );

    await expect(analyzeCode("x = 1", "python", {})).resolves.not.toThrow();
  });
});
