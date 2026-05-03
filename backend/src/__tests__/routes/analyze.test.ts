import request from "supertest";
import { createApp } from "../../app";
import type { AppConfig } from "../../config";
import * as openrouterService from "../../services/openrouter";

// Mock the OpenRouter service so tests never make real HTTP calls
jest.mock("../../services/openrouter");
const mockStreamCompletion = openrouterService.streamCompletion as jest.Mock;

const TEST_CONFIG: AppConfig = {
  apiKey: "test-key",
  model: "test-model",
  port: 3001,
  corsOrigin: "http://localhost:5173",
};

const app = createApp(TEST_CONFIG);

/** Minimal valid AnalysisResult as the model would return it. */
const FAKE_RESULT = {
  summary: "No issues found",
  language_detected: "python",
  overall_quality: "good",
  issues: [],
  optimized_code: "x = 1",
  improvements: [],
};

/**
 * Parses an SSE response body into an array of typed events.
 * Each returned object has the event name and its parsed data payload.
 */
function parseSseBody(body: string): Array<{ event: string; data: unknown }> {
  const events: Array<{ event: string; data: unknown }> = [];
  let currentEvent = "";

  for (const line of body.split("\n")) {
    if (line.startsWith("event: ")) {
      currentEvent = line.slice(7).trim();
    } else if (line.startsWith("data: ")) {
      try {
        events.push({
          event: currentEvent,
          data: JSON.parse(line.slice(6)),
        });
      } catch {
        // ignore unparseable lines
      }
    }
  }
  return events;
}

// ---------------------------------------------------------------------------
// Validation — HTTP 400 responses (no SSE stream opened)
// ---------------------------------------------------------------------------

describe("POST /api/analyze — validation", () => {
  it("returns 400 when code is missing", async () => {
    const res = await request(app)
      .post("/api/analyze")
      .send({ language: "python" });
    expect(res.status).toBe(400);
  });

  it("returns 400 when code is an empty string", async () => {
    const res = await request(app)
      .post("/api/analyze")
      .send({ code: "   ", language: "python" });
    expect(res.status).toBe(400);
  });

  it("returns 400 when code exceeds the maximum length", async () => {
    const res = await request(app)
      .post("/api/analyze")
      .send({ code: "x".repeat(50_001), language: "python" });
    expect(res.status).toBe(400);
  });

  it("returns 400 when language is missing", async () => {
    const res = await request(app)
      .post("/api/analyze")
      .send({ code: "x = 1" });
    expect(res.status).toBe(400);
  });

  it("includes the offending field name in the 400 response", async () => {
    const res = await request(app)
      .post("/api/analyze")
      .send({ language: "python" });
    expect(res.body.field).toBe("code");
  });
});

// ---------------------------------------------------------------------------
// Successful analysis — SSE stream with status → token → result events
// ---------------------------------------------------------------------------

describe("POST /api/analyze — success", () => {
  beforeEach(() => jest.resetAllMocks());

  it("opens an SSE stream (Content-Type: text/event-stream)", async () => {
    mockStreamCompletion.mockImplementation(
      async (_p: unknown, onChunk: (t: string) => void) => {
        onChunk(JSON.stringify(FAKE_RESULT));
      }
    );

    const res = await request(app)
      .post("/api/analyze")
      .send({ code: "x = 1", language: "python" });

    expect(res.headers["content-type"]).toMatch(/text\/event-stream/);
  });

  it("emits a status event first", async () => {
    mockStreamCompletion.mockImplementation(
      async (_p: unknown, onChunk: (t: string) => void) => {
        onChunk(JSON.stringify(FAKE_RESULT));
      }
    );

    const res = await request(app)
      .post("/api/analyze")
      .send({ code: "x = 1", language: "python" });

    const events = parseSseBody(res.text);
    expect(events.some((e) => e.event === "status")).toBe(true);
  });

  it("emits at least one token event", async () => {
    mockStreamCompletion.mockImplementation(
      async (_p: unknown, onChunk: (t: string) => void) => {
        onChunk(JSON.stringify(FAKE_RESULT));
      }
    );

    const res = await request(app)
      .post("/api/analyze")
      .send({ code: "x = 1", language: "python" });

    const events = parseSseBody(res.text);
    expect(events.some((e) => e.event === "token")).toBe(true);
  });

  it("emits a result event with the parsed AnalysisResult", async () => {
    mockStreamCompletion.mockImplementation(
      async (_p: unknown, onChunk: (t: string) => void) => {
        onChunk(JSON.stringify(FAKE_RESULT));
      }
    );

    const res = await request(app)
      .post("/api/analyze")
      .send({ code: "x = 1", language: "python" });

    const events = parseSseBody(res.text);
    const resultEvent = events.find((e) => e.event === "result");
    expect(resultEvent).toBeDefined();
    expect((resultEvent!.data as typeof FAKE_RESULT).overall_quality).toBe(
      "good"
    );
  });

  it("passes includeOptimized: false to the service when requested", async () => {
    mockStreamCompletion.mockImplementation(
      async (_p: unknown, onChunk: (t: string) => void) => {
        onChunk(JSON.stringify(FAKE_RESULT));
      }
    );

    await request(app)
      .post("/api/analyze")
      .send({ code: "x = 1", language: "python", includeOptimized: false });

    const callArgs = mockStreamCompletion.mock.calls[0][0] as {
      messages: Array<{ content: string }>;
    };
    const userMsg = callArgs.messages[1].content;
    expect(userMsg).toContain("empty string");
  });
});

// ---------------------------------------------------------------------------
// Error paths — SSE error events when the service layer throws
// ---------------------------------------------------------------------------

describe("POST /api/analyze — error handling", () => {
  beforeEach(() => jest.resetAllMocks());

  it("emits an error event when OpenRouter returns a non-2xx status", async () => {
    mockStreamCompletion.mockRejectedValue(
      new openrouterService.OpenRouterError(429, "Rate limited")
    );

    const res = await request(app)
      .post("/api/analyze")
      .send({ code: "x = 1", language: "python" });

    const events = parseSseBody(res.text);
    const errorEvent = events.find((e) => e.event === "error");
    expect(errorEvent).toBeDefined();
  });

  it("emits an error event when the model returns unparseable JSON", async () => {
    mockStreamCompletion.mockImplementation(
      async (_p: unknown, onChunk: (t: string) => void) => {
        onChunk("this is not json at all");
      }
    );

    const res = await request(app)
      .post("/api/analyze")
      .send({ code: "x = 1", language: "python" });

    const events = parseSseBody(res.text);
    expect(events.some((e) => e.event === "error")).toBe(true);
  });

  it("emits an error event for generic runtime errors", async () => {
    mockStreamCompletion.mockRejectedValue(new Error("Network timeout"));

    const res = await request(app)
      .post("/api/analyze")
      .send({ code: "x = 1", language: "python" });

    const events = parseSseBody(res.text);
    expect(events.some((e) => e.event === "error")).toBe(true);
  });
});
