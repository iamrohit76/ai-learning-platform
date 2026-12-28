import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Register from "../src/pages/Register";
import { registerUser } from "../src/services/auth.service";

vi.mock("../src/services/auth.service", () => ({
  registerUser: vi.fn(),
}));

function renderRegister(initialEntry = "/register") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<h1>Email verification</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Full name"), "Rohit Kumar");
  await user.type(screen.getByLabelText("Email address"), "rohit@example.com");
  await user.type(screen.getByLabelText("Password"), "Learnsphere123");
  await user.type(screen.getByLabelText("Confirm password"), "Learnsphere123");
  await user.click(screen.getByRole("checkbox"));
}

describe("registration", () => {
  beforeEach(() => {
    vi.mocked(registerUser).mockResolvedValue({
      success: true,
      message: "Account created",
      data: { user: { id: "user-1", name: "Rohit Kumar", email: "rohit@example.com", role: "student", isEmailVerified: false } },
    });
  });

  it("shows a password mismatch and does not submit invalid credentials", async () => {
    const user = userEvent.setup();
    renderRegister();

    await user.type(screen.getByLabelText("Full name"), "Rohit Kumar");
    await user.type(screen.getByLabelText("Email address"), "rohit@example.com");
    await user.type(screen.getByLabelText("Password"), "learnsphere123");
    await user.type(screen.getByLabelText("Confirm password"), "different123");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Create student account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Passwords do not match.");
    expect(registerUser).not.toHaveBeenCalled();
  });

  it("submits the selected instructor role and continues to email verification", async () => {
    const user = userEvent.setup();
    renderRegister();

    await user.click(screen.getByRole("button", { name: "Instructor" }));
    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Create instructor account" }));

    await waitFor(() => expect(registerUser).toHaveBeenCalledWith(
      "Rohit Kumar",
      "rohit@example.com",
      "Learnsphere123",
      "instructor",
    ));
    expect(await screen.findByRole("heading", { name: "Email verification" })).toBeInTheDocument();
  });
});
