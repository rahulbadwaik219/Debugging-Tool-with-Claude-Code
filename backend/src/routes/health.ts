/**
 * Health-check route.
 *
 * Used by container orchestrators (Docker, Kubernetes) and uptime monitors to
 * verify the process is alive and the HTTP server is accepting connections.
 */

import { Router, Request, Response } from "express";

export const healthRouter = Router();

/**
 * GET /api/health
 *
 * Liveness probe — always returns HTTP 200 with `{ ok: true }`.
 * No database or external service checks are performed here; this endpoint
 * only confirms that the Node.js process and Express are running.
 */
healthRouter.get("/health", (_req: Request, res: Response) => {
  res.json({ ok: true });
});
