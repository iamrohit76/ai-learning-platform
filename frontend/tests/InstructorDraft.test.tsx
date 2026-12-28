import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import InstructorAIDrafts from "../src/pages/InstructorAIDrafts";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn() }));
vi.mock("../src/services/api", () => ({ default: api }));
vi.mock("../src/services/course.service", () => ({
  getAvailableCourses: async () => ({ data: [{ _id: "course", title: "C Programming" }] }),
}));
vi.mock("../src/services/material.service", () => ({ getCourseMaterials: async () => [] }));

test("generates without a file and strips database option IDs when saving review", async () => {
  const draft = { _id: "draft", topic: "binary tree", difficulty: "easy", questions: [{
    _id: "question", createdAt: "2026-01-01", updatedAt: "2026-01-02",
    questionText: "Maximum children per node?", questionType: "mcq", marks: 1,
    correctOptionIndex: 1, options: ["1","2","3","4"].map(text => ({ _id: text, text })),
    status: "draft", explanation: "A binary tree has at most two children per node.",
  }] };
  api.get.mockResolvedValue({ data: { data: { drafts: [] } } });
  api.post.mockResolvedValue({ data: { data: { draft } } });
  api.patch.mockResolvedValue({ data: { data: { draft } } });
  render(<InstructorAIDrafts />);
  await screen.findByText("C Programming");
  fireEvent.change(screen.getByPlaceholderText("e.g., Binary Trees"), { target: { value: "binary tree" } });
  fireEvent.click(screen.getByRole("button", { name: /Generate Draft/ }));
  const save = await screen.findByRole("button", { name: /Save Review/ });
  expect(api.post.mock.calls[0][1]).toMatchObject({ courseId: "course", topic: "binary tree" });
  expect(api.post.mock.calls[0][1]).not.toHaveProperty("materialId");
  fireEvent.click(screen.getByRole("button", { name: "Approve" }));
  fireEvent.click(save);
  await waitFor(() => expect(api.patch).toHaveBeenCalledOnce());
  expect(api.patch.mock.calls[0][1].questions[0].options[0]).toEqual({ text: "1" });
  expect(api.patch.mock.calls[0][1].questions[0]).toMatchObject({ _id: "question", status: "approved" });
  expect(api.patch.mock.calls[0][1].questions[0]).not.toHaveProperty("createdAt");
  expect(api.patch.mock.calls[0][1].questions[0]).not.toHaveProperty("updatedAt");
});
