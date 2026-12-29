import { once } from "node:events";
import { afterAll, afterEach, beforeAll, expect, jest, test } from "@jest/globals";
import jwt from "jsonwebtoken";
// Bypass pdf-parse's standalone demo, which reads a sample PDF under Jest.
jest.mock("pdf-parse", () => jest.requireActual("pdf-parse/lib/pdf-parse.js"));
const { default: app } = await import("../app.js");
import User from "../models/User.js";

let server;
let base;

beforeAll(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = `http://127.0.0.1:${server.address().port}/api`;
});

afterEach(() => jest.restoreAllMocks());
afterAll(() => new Promise(resolve => server.close(resolve)));

async function request(path, status, options) {
  const response = await fetch(base + path, options);
  const body = await response.json();
  expect(response.status).toBe(status);
  expect(body.success).toBe(response.ok);
  return { body, headers: response.headers };
}

test("health responds with a timestamp and security headers", async () => {
  const { body, headers } = await request("/health", 200);
  expect(new Date(body.timestamp).toISOString()).toBe(body.timestamp);
  expect(headers.has("x-powered-by")).toBe(false);
  expect(headers.get("x-content-type-options")).toBe("nosniff");
});

test.each([
  "/users/profile", "/quizzes", "/student/quizzes", "/courses",
  "/modules/507f1f77bcf86cd799439011", "/lessons/507f1f77bcf86cd799439011",
  "/materials/course/507f1f77bcf86cd799439011", "/notifications",
  "/announcements", "/enrollments/my-courses", "/progress/dashboard",
  "/instructor/analytics/overview", "/admin/analytics/overview",
  "/admin/quizzes", "/categories", "/reports", "/search",
  "/study-planner/plans", "/gamification/profile", "/achievements/my",
  "/ai/summarize",
])("%s requires authentication", async path => {
  const method = path === "/ai/summarize" ? "POST" : "GET";
  const { body } = await request(path, 401, { method });
  expect(body.message).toMatch(/authentication required/i);
});

test("a verified student cannot access admin quizzes", async () => {
  const secret = "local-test-only-access-token-secret";
  jest.replaceProperty(process, "env", { ...process.env, JWT_ACCESS_SECRET: secret });
  const sub = "507f1f77bcf86cd799439011";
  const lookup = jest.spyOn(User, "findById").mockResolvedValue({
    _id: sub, role: "student", accountStatus: "active", isEmailVerified: true,
  });
  await request("/admin/quizzes", 403, {
    headers: { authorization: "Bearer " + jwt.sign({ sub }, secret) },
  });
  expect(lookup).toHaveBeenCalledWith(sub);
});

test("invalid login input is rejected before database access", async () => {
  const lookup = jest.spyOn(User, "findOne").mockResolvedValue(null);
  await request("/auth/login", 400, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
  });
  expect(lookup).not.toHaveBeenCalled();
});

test("unknown routes return a JSON error", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  const { body } = await request("/missing", 404);
  expect(body.message).toContain("GET /api/missing");
});
