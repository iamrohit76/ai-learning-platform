import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import ChatAnswer from "../src/components/ChatAnswer";

test("formats explanations and preserves example code", () => {
  const content = [
    "A **pointer** stores an address.", "", "1. Declare `x`.", "2. Take its address.",
    "", "### Example", "", "```c", "int x = 5;", "int *p = &x;", "```",
    "", "Reading `*p` gives 5.",
  ].join("\n");
  const { container } = render(<ChatAnswer content={content} />);
  expect(screen.getByRole("heading", { name: "Example" })).toBeVisible();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(container.querySelector("strong")).toHaveTextContent("pointer");
  expect(container.querySelector("pre code")?.textContent).toBe("int x = 5;\nint *p = &x;\n");
});

test("renders topic steps, examples and takeaways as distinct sections", () => {
  const content = "## Step 1: Define an array\n\nAn **array** stores elements.\n\n### Example\n\nRead `arr[0]`.\n\n> **Key takeaway** Indexing starts at zero.";
  const { container } = render(<ChatAnswer explanation content={content} />);
  expect(screen.getByRole("heading", { name: /Step 1/ })).toHaveClass("text-indigo-800");
  expect(screen.getByRole("heading", { name: "Example" })).toHaveClass("text-teal-800");
  expect(container.querySelector("blockquote")).toHaveClass("bg-amber-50");
  expect(container.querySelector("code")).toHaveTextContent("arr[0]");
  expect(container).not.toHaveTextContent("**");
});

test("does not load remote images or render raw HTML", () => {
  const { container } = render(<ChatAnswer content={'![pixel](https://example.org/img)\n\n<img src="bad">'}/>);
  expect(container.querySelector("img")).toBeNull();
});
