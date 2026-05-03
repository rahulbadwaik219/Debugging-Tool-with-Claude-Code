import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IssueCard } from "../../components/IssueCard";
import type { Issue } from "../../types/analysis";

/** A realistic issue fixture reused across tests. */
const ISSUE: Issue = {
  id: 1,
  type: "syntax",
  severity: "error",
  line_start: 10,
  line_end: 10,
  title: "Missing colon in function definition",
  description: "The function header is missing its trailing colon.",
  fix_code: "def add(a, b):",
  explanation: "Python requires a colon at the end of every function header.",
};

describe("IssueCard", () => {
  // --- Collapsed state (default) ---

  it("renders the issue title", () => {
    render(<IssueCard issue={ISSUE} />);
    expect(
      screen.getByText("Missing colon in function definition")
    ).toBeInTheDocument();
  });

  it("renders the line number", () => {
    render(<IssueCard issue={ISSUE} />);
    expect(screen.getByText(/Line 10/)).toBeInTheDocument();
  });

  it("does not show the description initially (collapsed)", () => {
    render(<IssueCard issue={ISSUE} />);
    expect(
      screen.queryByText("The function header is missing its trailing colon.")
    ).not.toBeInTheDocument();
  });

  it("does not show fix_code initially (collapsed)", () => {
    render(<IssueCard issue={ISSUE} />);
    expect(screen.queryByText("def add(a, b):")).not.toBeInTheDocument();
  });

  // --- Expanded state ---

  it("shows description after clicking the header", async () => {
    render(<IssueCard issue={ISSUE} />);
    await userEvent.click(
      screen.getByRole("button", { name: /Missing colon/i })
    );
    expect(
      screen.getByText("The function header is missing its trailing colon.")
    ).toBeInTheDocument();
  });

  it("shows fix_code after expanding", async () => {
    render(<IssueCard issue={ISSUE} />);
    await userEvent.click(
      screen.getByRole("button", { name: /Missing colon/i })
    );
    expect(screen.getByText("def add(a, b):")).toBeInTheDocument();
  });

  it("shows explanation after expanding", async () => {
    render(<IssueCard issue={ISSUE} />);
    await userEvent.click(
      screen.getByRole("button", { name: /Missing colon/i })
    );
    expect(
      screen.getByText(
        "Python requires a colon at the end of every function header."
      )
    ).toBeInTheDocument();
  });

  it("collapses again when header is clicked a second time", async () => {
    render(<IssueCard issue={ISSUE} />);
    const header = screen.getByRole("button", { name: /Missing colon/i });
    await userEvent.click(header);
    await userEvent.click(header);
    expect(
      screen.queryByText("The function header is missing its trailing colon.")
    ).not.toBeInTheDocument();
  });

  // --- Line number click ---

  it("calls onLineClick with line_start when the line button is clicked", async () => {
    const onLineClick = vi.fn();
    render(<IssueCard issue={ISSUE} onLineClick={onLineClick} />);
    await userEvent.click(screen.getByText(/Line 10/));
    expect(onLineClick).toHaveBeenCalledWith(10);
  });

  it("does not expand/collapse the card when only the line button is clicked", async () => {
    render(<IssueCard issue={ISSUE} />);
    await userEvent.click(screen.getByText(/Line 10/));
    // Card should still be collapsed
    expect(
      screen.queryByText("The function header is missing its trailing colon.")
    ).not.toBeInTheDocument();
  });

  // --- Multi-line range ---

  it("shows a range when line_end differs from line_start", () => {
    const multiLine = { ...ISSUE, line_start: 5, line_end: 8 };
    render(<IssueCard issue={multiLine} />);
    expect(screen.getByText(/5–8/)).toBeInTheDocument();
  });

  it("does not show a range when line_start equals line_end", () => {
    render(<IssueCard issue={ISSUE} />);
    // Should show "Line 10" but NOT "10–10"
    expect(screen.queryByText(/10–10/)).not.toBeInTheDocument();
  });
});
