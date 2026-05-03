import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SummaryBar } from "../../components/SummaryBar";
import type { AnalysisResult, Issue } from "../../types/analysis";

/** Helper to build an Issue with a given severity. */
function makeIssue(severity: Issue["severity"], id: number): Issue {
  return {
    id,
    type: "runtime",
    severity,
    line_start: id,
    line_end: id,
    title: `Issue ${id}`,
    description: "...",
    fix_code: "",
    explanation: "",
  };
}

/** Minimal base result; override fields per test. */
const BASE_RESULT: AnalysisResult = {
  summary: "Code analysis complete",
  language_detected: "python",
  overall_quality: "good",
  issues: [],
  optimized_code: "",
  improvements: [],
};

describe("SummaryBar", () => {
  it("renders the overall quality badge", () => {
    render(<SummaryBar result={BASE_RESULT} />);
    expect(screen.getByText("No issues")).toBeInTheDocument();
  });

  it("renders the detected language", () => {
    render(<SummaryBar result={BASE_RESULT} />);
    expect(screen.getByText("python")).toBeInTheDocument();
  });

  it("renders the summary text from the model", () => {
    render(<SummaryBar result={BASE_RESULT} />);
    expect(screen.getByText("Code analysis complete")).toBeInTheDocument();
  });

  it("shows 'No issues detected' when the issues array is empty", () => {
    render(<SummaryBar result={BASE_RESULT} />);
    expect(screen.getByText("No issues detected")).toBeInTheDocument();
  });

  it("shows the error count when there are errors", () => {
    const result: AnalysisResult = {
      ...BASE_RESULT,
      overall_quality: "poor",
      issues: [makeIssue("error", 1), makeIssue("error", 2)],
    };
    render(<SummaryBar result={result} />);
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("errors")).toBeInTheDocument();
  });

  it("uses singular 'error' label for exactly 1 error", () => {
    const result: AnalysisResult = {
      ...BASE_RESULT,
      overall_quality: "poor",
      issues: [makeIssue("error", 1)],
    };
    render(<SummaryBar result={result} />);
    expect(screen.getByText("error")).toBeInTheDocument();
    expect(screen.queryByText("errors")).not.toBeInTheDocument();
  });

  it("shows the warning count when there are warnings", () => {
    const result: AnalysisResult = {
      ...BASE_RESULT,
      overall_quality: "fair",
      issues: [makeIssue("warning", 1)],
    };
    render(<SummaryBar result={result} />);
    expect(screen.getByText("warning")).toBeInTheDocument();
  });

  it("shows the info count when there are info issues", () => {
    const result: AnalysisResult = {
      ...BASE_RESULT,
      issues: [makeIssue("info", 1), makeIssue("info", 2)],
    };
    render(<SummaryBar result={result} />);
    expect(screen.getByText("suggestions")).toBeInTheDocument();
  });

  it("does not show error count when there are no errors", () => {
    render(<SummaryBar result={BASE_RESULT} />);
    expect(screen.queryByText("errors")).not.toBeInTheDocument();
  });

  it("renders 'Errors found' badge for poor quality", () => {
    const result: AnalysisResult = {
      ...BASE_RESULT,
      overall_quality: "poor",
      issues: [makeIssue("error", 1)],
    };
    render(<SummaryBar result={result} />);
    expect(screen.getByText("Errors found")).toBeInTheDocument();
  });
});
