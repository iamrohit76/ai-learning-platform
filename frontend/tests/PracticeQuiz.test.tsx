import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import PracticeQuiz from "../src/components/PracticeQuiz";
import type { AIQuestion } from "../src/services/ai";

const question: AIQuestion = {
  questionText: "What is 4 / 2?", questionType: "mcq", marks: 1,
  options: ["2", "4", "6", "8"].map(text => ({ text })),
  correctOptionIndex: 0, explanation: "Two **equal groups** of two make four.",
};

function Quiz() {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  return <PracticeQuiz questions={[question, { ...question, questionText: "What is 2 + 2?", correctOptionIndex: 1, explanation: "Two pairs make four." }]}
    answers={answers} onChoose={(index, value) => setAnswers({ ...answers, [index]: value })}
    onReset={() => setAnswers({})} />;
}

test("keeps answers hidden until selection, scores each question once and resets", async () => {
  const user = userEvent.setup();
  render(<Quiz />);
  const first = within(screen.getByRole("article", { name: "Question 1" }));
  const second = within(screen.getByRole("article", { name: "Question 2" }));
  const choices = first.getAllByRole("button");
  expect(choices.every(button => button.getAttribute("aria-pressed") === "false")).toBe(true);
  expect(new Set(choices.map(button => button.className)).size).toBe(1);
  expect(screen.queryByText("equal groups")).toBeNull();
  await user.click(choices[1]);
  expect(first.getByRole("status")).toHaveTextContent("Incorrect. The answer is A. 2");
  expect(first.getByText("equal groups").tagName).toBe("STRONG");
  expect(choices[0]).toBeDisabled();
  expect(second.getByRole("status")).toBeEmptyDOMElement();
  expect(screen.queryByText("Two pairs make four.")).toBeNull();
  await user.click(second.getAllByRole("button")[1]);
  expect(second.getByRole("status")).toHaveTextContent("Correct! The answer is B. 4");
  expect(screen.getByText("1 correct")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Try again" }));
  expect(screen.getByText("0 of 2 answered")).toBeVisible();
  expect(choices[0]).toBeEnabled();
  expect(screen.queryByText("equal groups")).toBeNull();
});
