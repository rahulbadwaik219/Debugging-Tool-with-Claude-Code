import { countIssuesBySeverity } from "../../utils/issueCounts";
import type { Issue } from "../../types/analysis";

/** Helper to build a minimal Issue with a given severity. */
function makeIssue(severity: Issue["severity"], id = 1): Issue {
  return {
    id,
    type: "syntax",
    severity,
    line_start: 1,
    line_end: 1,
    title: "Test issue",
    description: "Description",
    fix_code: "",
    explanation: "",
  };
}

describe("countIssuesBySeverity", () => {
  it("returns all zeros for an empty array", () => {
    expect(countIssuesBySeverity([])).toEqual({
      errors: 0,
      warnings: 0,
      infos: 0,
    });
  });

  it("counts a single error correctly", () => {
    expect(countIssuesBySeverity([makeIssue("error")])).toEqual({
      errors: 1,
      warnings: 0,
      infos: 0,
    });
  });

  it("counts a single warning correctly", () => {
    expect(countIssuesBySeverity([makeIssue("warning")])).toEqual({
      errors: 0,
      warnings: 1,
      infos: 0,
    });
  });

  it("counts a single info correctly", () => {
    expect(countIssuesBySeverity([makeIssue("info")])).toEqual({
      errors: 0,
      warnings: 0,
      infos: 1,
    });
  });

  it("counts multiple issues of the same severity", () => {
    const issues = [makeIssue("error", 1), makeIssue("error", 2)];
    expect(countIssuesBySeverity(issues).errors).toBe(2);
  });

  it("counts mixed severities independently", () => {
    const issues = [
      makeIssue("error", 1),
      makeIssue("error", 2),
      makeIssue("warning", 3),
      makeIssue("info", 4),
      makeIssue("info", 5),
    ];
    expect(countIssuesBySeverity(issues)).toEqual({
      errors: 2,
      warnings: 1,
      infos: 2,
    });
  });

  it("sum of all counts equals the total number of issues", () => {
    const issues = [makeIssue("error"), makeIssue("warning"), makeIssue("info")];
    const { errors, warnings, infos } = countIssuesBySeverity(issues);
    expect(errors + warnings + infos).toBe(issues.length);
  });
});
