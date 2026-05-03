import { streamCompletion, OpenRouterError } from "../../services/openrouter";
import type { StreamCompletionParams } from "../../services/openrouter";

/** Builds a mock ReadableStream from an array of SSE line strings. */
function makeSseStream(lines: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const line of lines) {
        controller.enqueue(encoder.encode(line + "\n"));
      }
      controller.close();
    },
  });
}

/** Minimal params used across tests. */
const PARAMS: StreamCompletionParams = {
  apiKey: "test-key",
  model: "test-model",
  messages: [{ role: "user", content: "analyze this" }],
};

describe("streamCompletion", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("calls onChunk with each non-empty delta content", async () => {
    const sseLines = [
      `data: ${JSON.stringify({ choices: [{ delta: { content: "hello" } }] })}`,
      `data: ${JSON.stringify({ choices: [{ delta: { content: " world" } }] })}`,
      "data: [DONE]",
    ];

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: makeSseStream(sseLines),
    });

    const chunks: string[] = [];
    await streamCompletion(PARAMS, (text) => chunks.push(text));

    expect(chunks).toEqual(["hello", " world"]);
  });

  it("does not call onChunk for the [DONE] sentinel", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: makeSseStream(["data: [DONE]"]),
    });

    const onChunk = jest.fn();
    await streamCompletion(PARAMS, onChunk);

    expect(onChunk).not.toHaveBeenCalled();
  });

  it("does not call onChunk for chunks with empty content", async () => {
    const sseLines = [
      `data: ${JSON.stringify({ choices: [{ delta: { content: "" } }] })}`,
      "data: [DONE]",
    ];

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: makeSseStream(sseLines),
    });

    const onChunk = jest.fn();
    await streamCompletion(PARAMS, onChunk);

    expect(onChunk).not.toHaveBeenCalled();
  });

  it("skips lines that are not prefixed with 'data: '", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: makeSseStream(["event: ping", "id: 1", "data: [DONE]"]),
    });

    const onChunk = jest.fn();
    await streamCompletion(PARAMS, onChunk);

    expect(onChunk).not.toHaveBeenCalled();
  });

  it("gracefully skips malformed JSON chunks", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: makeSseStream(["data: {not-valid-json}", "data: [DONE]"]),
    });

    const chunks: string[] = [];
    await expect(
      streamCompletion(PARAMS, (t) => chunks.push(t))
    ).resolves.not.toThrow();
    expect(chunks).toHaveLength(0);
  });

  it("throws OpenRouterError when the API returns a non-2xx status", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      body: null,
      text: async () => '{"error":"Unauthorized"}',
    });

    await expect(streamCompletion(PARAMS, jest.fn())).rejects.toBeInstanceOf(
      OpenRouterError
    );
  });

  it("attaches the HTTP status code to the OpenRouterError", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      body: null,
      text: async () => "Rate limited",
    });

    try {
      await streamCompletion(PARAMS, jest.fn());
      fail("expected OpenRouterError");
    } catch (err) {
      expect((err as OpenRouterError).statusCode).toBe(429);
    }
  });

  it("sends Authorization: Bearer <apiKey> header", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: makeSseStream(["data: [DONE]"]),
    });

    await streamCompletion({ ...PARAMS, apiKey: "sk-abc" }, jest.fn());

    const [, options] = (global.fetch as jest.Mock).mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect((options.headers as Record<string, string>).Authorization).toBe(
      "Bearer sk-abc"
    );
  });

  it("sends the model and messages in the request body", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: makeSseStream(["data: [DONE]"]),
    });

    await streamCompletion(PARAMS, jest.fn());

    const [, options] = (global.fetch as jest.Mock).mock.calls[0] as [
      string,
      RequestInit,
    ];
    const body = JSON.parse(options.body as string) as Record<string, unknown>;
    expect(body.model).toBe("test-model");
    expect(body.messages).toEqual(PARAMS.messages);
    expect(body.stream).toBe(true);
  });
});
