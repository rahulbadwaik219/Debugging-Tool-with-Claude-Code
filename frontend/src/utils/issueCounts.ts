/**
 * Utility helpers for working with collections of {@link Issue} objects.
 *
 * Pure functions — no side effects, no React dependency — making them trivial
 * to unit test and safe to call from any context.
 */

import type { Issue } from "../types/analysis";

/** Counts of issues grouped by severity level. */
export interface IssueCounts {
  errors: number;
  warnings: number;
  infos: number;
}

/**
 * Counts the issues in an array by severity.
 *
 * Precondition: `issues` is an array (may be empty).
 * Postcondition: all three counts are ≥ 0 and their sum equals `issues.length`.
 *
 * @param issues - The list of issues returned by an analysis.
 * @returns An {@link IssueCounts} object with `errors`, `warnings`, and `infos`.
 */
export function countIssuesBySeverity(issues: Issue[]): IssueCounts {
  return {
    errors: issues.filter((i) => i.severity === "error").length,
    warnings: issues.filter((i) => i.severity === "warning").length,
    infos: issues.filter((i) => i.severity === "info").length,
  };
}
