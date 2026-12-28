import { expect, test, vi } from "vitest";
import { refreshAccessToken } from "../src/services/auth.service";
import { clearAuthStorage, hydrateRememberedSession, storeAuthSession } from "../src/services/authStorage";

const post = vi.hoisted(() => vi.fn());
vi.mock("axios", () => ({default:{create: () => ({post})}}));

test("remembered sessions restore and logout removes them from both stores", () => {
  const user = { id: "student", name:"Learner", email:"student@example.invalid", role:"student", isEmailVerified:true };
  const tokens = {accessToken:crypto.randomUUID(), refreshToken:crypto.randomUUID()};
  storeAuthSession(user, tokens, true);
  sessionStorage.clear();
  hydrateRememberedSession();
  expect(sessionStorage.getItem("accessToken")).toEqual(tokens.accessToken);
  clearAuthStorage();
  hydrateRememberedSession();
  expect(sessionStorage.getItem("accessToken")).toBeNull();
  expect(localStorage.getItem("refreshToken")).toBeNull();
});

test("a late refresh cannot restore a logged-out session", async () => {
  sessionStorage.setItem("refreshToken", crypto.randomUUID());
  const tokens = {accessToken:crypto.randomUUID(), refreshToken:crypto.randomUUID()};
  post.mockResolvedValueOnce({ data:{ data:tokens } });
  const pending = refreshAccessToken();
  clearAuthStorage();
  await expect(pending).rejects.toThrow("Session changed");
  expect(sessionStorage.getItem("accessToken")).toBeNull();
  expect(sessionStorage.getItem("refreshToken")).toBeNull();
});
