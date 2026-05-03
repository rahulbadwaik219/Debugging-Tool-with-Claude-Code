/**
 * Application configuration.
 *
 * All runtime settings come from environment variables so the same build can
 * run in development, staging, and production without code changes.
 *
 * Call {@link loadConfig} once at startup; pass the resulting object down to
 * every module that needs it (dependency injection over global state).
 */

/** All tuneable settings for the server. */
export interface AppConfig {
  /** OpenRouter API key used in the Authorization header. */
  apiKey: string;
  /** OpenRouter model identifier, e.g. "openai/gpt-oss-120b:free". */
  model: string;
  /** TCP port the Express server binds to. */
  port: number;
  /** Allowed CORS origin for the frontend dev server. */
  corsOrigin: string;
}

/**
 * Reads and validates configuration from environment variables.
 *
 * Preconditions:
 *   - Either OPENROUTER_API_KEY or ANTHROPIC_API_KEY must be set and non-empty.
 *
 * Postcondition: the returned object is fully populated; no field is undefined.
 *
 * @returns A validated {@link AppConfig}.
 * @throws {Error} when no API key is found in the environment.
 */
export function loadConfig(): AppConfig {
  // Prefer the more specific OPENROUTER_API_KEY; fall back to the generic one.
  const apiKey =
    process.env.OPENROUTER_API_KEY ?? process.env.ANTHROPIC_API_KEY ?? "";

  if (!apiKey) {
    throw new Error(
      "Missing API key. Set OPENROUTER_API_KEY in your .env file."
    );
  }

  return {
    apiKey,
    model: process.env.MODEL ?? "openai/gpt-oss-120b:free",
    port: Number(process.env.PORT ?? 3001),
    corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  };
}
