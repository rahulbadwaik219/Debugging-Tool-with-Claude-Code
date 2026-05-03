import { loadConfig } from "../config";

describe("loadConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    // Reset env before every test to avoid bleed between cases
    process.env = { ...originalEnv };
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.MODEL;
    delete process.env.PORT;
    delete process.env.CORS_ORIGIN;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns apiKey from OPENROUTER_API_KEY", () => {
    process.env.OPENROUTER_API_KEY = "or-key";
    expect(loadConfig().apiKey).toBe("or-key");
  });

  it("falls back to ANTHROPIC_API_KEY when OPENROUTER_API_KEY is absent", () => {
    process.env.ANTHROPIC_API_KEY = "ant-key";
    expect(loadConfig().apiKey).toBe("ant-key");
  });

  it("prefers OPENROUTER_API_KEY over ANTHROPIC_API_KEY when both are set", () => {
    process.env.OPENROUTER_API_KEY = "or-key";
    process.env.ANTHROPIC_API_KEY = "ant-key";
    expect(loadConfig().apiKey).toBe("or-key");
  });

  it("throws when neither API key env var is set", () => {
    expect(() => loadConfig()).toThrow("Missing API key");
  });

  it("uses default model when MODEL is not set", () => {
    process.env.OPENROUTER_API_KEY = "key";
    expect(loadConfig().model).toBe("openai/gpt-oss-120b:free");
  });

  it("uses MODEL from env when set", () => {
    process.env.OPENROUTER_API_KEY = "key";
    process.env.MODEL = "custom/model";
    expect(loadConfig().model).toBe("custom/model");
  });

  it("uses default port 3001 when PORT is not set", () => {
    process.env.OPENROUTER_API_KEY = "key";
    expect(loadConfig().port).toBe(3001);
  });

  it("parses PORT from env as a number", () => {
    process.env.OPENROUTER_API_KEY = "key";
    process.env.PORT = "4000";
    expect(loadConfig().port).toBe(4000);
  });

  it("uses default corsOrigin when CORS_ORIGIN is not set", () => {
    process.env.OPENROUTER_API_KEY = "key";
    expect(loadConfig().corsOrigin).toBe("http://localhost:5173");
  });

  it("uses CORS_ORIGIN from env when set", () => {
    process.env.OPENROUTER_API_KEY = "key";
    process.env.CORS_ORIGIN = "https://myapp.com";
    expect(loadConfig().corsOrigin).toBe("https://myapp.com");
  });
});
