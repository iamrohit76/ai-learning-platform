import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import ProtectedRoute from "../src/components/ProtectedRoute";

afterEach(() => {
  sessionStorage.clear();
});

function renderProtected(role: "admin" | "instructor" | "student") {
  return render(
    <MemoryRouter initialEntries={[`/${role}`]}>
      <Routes>
        <Route element={<ProtectedRoute role={role} />}>
          <Route path={`/${role}`} element={<h1>{role} workspace</h1>} />
        </Route>
        <Route path="/login" element={<h1>Sign in</h1>} />
        <Route path="/admin/dashboard" element={<h1>Admin workspace</h1>} />
        <Route path="/instructor/dashboard" element={<h1>Instructor workspace</h1>} />
        <Route path="/dashboard" element={<h1>Student workspace</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("role protected routes", () => {
  it("redirects unauthenticated visitors to sign in", () => {
    renderProtected("student");
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("allows a matching signed-in user", () => {
    sessionStorage.setItem("accessToken", "test-access-token");
    sessionStorage.setItem("user", JSON.stringify({ role: "instructor" }));

    renderProtected("instructor");

    expect(screen.getByRole("heading", { name: "instructor workspace" })).toBeInTheDocument();
  });

  it("redirects a signed-in user away from a different role portal", () => {
    sessionStorage.setItem("accessToken", "test-access-token");
    sessionStorage.setItem("user", JSON.stringify({ role: "student" }));

    renderProtected("admin");

    expect(screen.getByRole("heading", { name: "Student workspace" })).toBeInTheDocument();
  });
});
