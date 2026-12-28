import { StrictMode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { expect, test, vi } from "vitest";
import VerifyEmail from "../src/pages/VerifyEmail";
import ResetPassword from "../src/pages/ResetPassword";
import ProtectedRoute from "../src/components/ProtectedRoute";
import { verifyEmail, resetPassword } from "../src/services/auth.service";

vi.mock("../src/services/auth.service", () => ({
  verifyEmail: vi.fn(), resetPassword: vi.fn(),
}));

test("registration shows inbox guidance without submitting a token", () => {
  render(<MemoryRouter initialEntries={[{pathname:"/verify-email",state:{ registered:true, sent:true, role:"instructor" }}]}>
    <VerifyEmail/>
  </MemoryRouter>);
  expect(screen.getByText("Check your inbox")).toBeVisible();
  expect(screen.getByRole("link", { name: /Continue/ })).toHaveAttribute("href", "/login?portal=instructor");
  expect(verifyEmail).not.toHaveBeenCalled();
});

test.each(["#", "?"])("consumes a %s verification link just once in StrictMode", async separator => {
  const token = "a".repeat(64);
  vi.mocked(verifyEmail).mockRejectedValueOnce(new Error("expired"));
  render(<StrictMode><MemoryRouter initialEntries={["/verify-email" + separator + "token=" + token]}>
    <VerifyEmail/>
  </MemoryRouter></StrictMode>);
  expect(await screen.findByRole("alert")).toHaveTextContent("expired");
  expect(verifyEmail).toHaveBeenCalledTimes(1);
  expect(verifyEmail).toHaveBeenCalledWith(token);
});

test("reset rejects passwords missing a required character type", async () => {
  const user = userEvent.setup();
  render(<MemoryRouter initialEntries={["/reset-password#token=" + "b".repeat(64)]}><ResetPassword/></MemoryRouter>);
  for (const label of ["New password", "Confirm new password"]) {
    await user.type(screen.getByLabelText(label), "lowercase123");
  }
  await user.click(screen.getByRole("button", { name: /Reset password/ }));
  expect(screen.getByRole("alert")).toHaveTextContent("uppercase");
  expect(resetPassword).not.toHaveBeenCalled();
});

test("invalid user state sends an instructor to login with their original destination", async () => {
  sessionStorage.setItem("user", "{");
  sessionStorage.setItem("accessToken", "invalid");
  function Destination() {
    const {search, state} = useLocation();
    return <p>{search} {state?.from}</p>;
  }
  render(<MemoryRouter initialEntries={["/instructor/courses?page=2"]}>
    <Routes>
      <Route element={<ProtectedRoute role="instructor"/>}>
        <Route path="/instructor/courses" element={<p>Private</p>}/>
      </Route>
      <Route path="/login" element={<Destination/>}/>
    </Routes>
  </MemoryRouter>);
  await waitFor(() => expect(screen.getByText("?portal=instructor /instructor/courses?page=2")).toBeVisible());
});
