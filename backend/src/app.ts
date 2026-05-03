/**
 * Express application factory.
 *
 * Keeping app creation separate from `server.listen` means the same `app`
 * object can be imported in tests (via `supertest`) without binding to a
 * network port, which prevents port-conflict errors between test runs.
 */

import cors from "cors";
import express from "express";
import type { AppConfig } from "./config";
import { healthRouter } from "./routes/health";
import { createAnalyzeRouter } from "./routes/analyze";

/**
 * Creates and configures the Express application.
 *
 * Registers global middleware (CORS, JSON body parsing) and mounts the API
 * routes under `/api`.
 *
 * @param config - Application configuration used to configure CORS and routes.
 * @returns A fully configured Express application ready to call `.listen()` on.
 */
export function createApp(config: AppConfig): express.Express {
  const app = express();

  // Allow cross-origin requests from the frontend dev server
  app.use(cors({ origin: config.corsOrigin }));

  // Parse JSON bodies up to 2 MB (enough for large code files)
  app.use(express.json({ limit: "2mb" }));

  // Mount API routes
  app.use("/api", healthRouter);
  app.use("/api", createAnalyzeRouter(config));

  return app;
}
