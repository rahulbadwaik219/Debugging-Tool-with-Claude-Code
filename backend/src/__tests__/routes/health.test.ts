import request from "supertest";
import express from "express";
import { healthRouter } from "../../routes/health";

// Mount the router in a minimal Express app for integration testing
const app = express();
app.use("/api", healthRouter);

describe("GET /api/health", () => {
  it("returns HTTP 200", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
  });

  it("returns { ok: true } as JSON", async () => {
    const res = await request(app).get("/api/health");
    expect(res.body).toEqual({ ok: true });
  });

  it("sets Content-Type to application/json", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["content-type"]).toMatch(/application\/json/);
  });
});
