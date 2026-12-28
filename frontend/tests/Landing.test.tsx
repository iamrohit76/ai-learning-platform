import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Landing from "../src/pages/Landing";
import { fetchCatalog, fetchOverview } from "../src/services/publicCatalog";

vi.mock("../src/pages/LandingCharts", () => ({ default: () => null }));
vi.mock("../src/services/publicCatalog", () => ({fetchCatalog: vi.fn(), fetchOverview: vi.fn()}));

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.mocked(fetchOverview).mockRejectedValue(new Error("offline"));
  vi.mocked(fetchCatalog).mockRejectedValue(new Error("offline"));
});
afterEach(() => vi.unstubAllGlobals());

test.each(["student", "admin", "instructor"])("links %s to their own portal", role => {
  render(<Landing role={role}/>);
  expect(screen.getAllByRole("link", { name: "Dashboard" }).every(a => a.getAttribute("href") === "/" + role + "/dashboard")).toBe(true);
  expect(screen.queryByText("Log in")).toBeNull();
  if (role === "student") expect(screen.getByText("Try AI Assistant")).toHaveAttribute("href", "/student/ai-assistant");
});

test("compacts the fixed navbar on scroll and restores it at the top", () => {
  render(<Landing/>);
  const header = screen.getByRole("navigation", {name:"Main navigation"}).closest("header");
  expect(header).not.toHaveClass("is-compact");
  vi.stubGlobal("scrollY", 120);
  fireEvent.scroll(window);
  expect(header).toHaveClass("is-compact");
  vi.stubGlobal("scrollY", 0);
  fireEvent.scroll(window);
  expect(header).not.toHaveClass("is-compact");
});

test("guest navigation, course request failures, retry and empty state", async () => {
  const user = userEvent.setup();
  render(<Landing/>);
  expect(screen.getByText("Loading courses…")).toBeVisible();
  expect(screen.getByText("Try AI Assistant")).toHaveAttribute("href", "/login");
  const nav = screen.getByRole("navigation", {name:"Main navigation"});
  await user.click(screen.getByLabelText("Open navigation menu"));
  expect(within(nav).getByText("Log in")).toHaveAttribute("href", "/login");
  expect(within(nav).getByText("Get started free")).toHaveAttribute("href", "/register");
  await user.click(screen.getByLabelText("Close navigation menu"));
  expect(nav).not.toHaveClass("is-open");
  vi.mocked(fetchCatalog).mockResolvedValueOnce({ data: [], pagination: {page:1,total:0,totalPages:0,limit:3} });
  await user.click(await screen.findByText("Retry courses"));
  expect(await screen.findByText("No courses have been published yet.")).toBeVisible();
  expect(screen.getByText("Retry overview")).toBeVisible();
});
