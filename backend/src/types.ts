/**
 * Shared domain types used across the backend.
 *
 * Keeping types in one place means a single source of truth: if the AI
 * schema changes, only this file and the system prompt need updating.
 */

/** The classification of a detected code problem. */
export type IssueType = "syntax" | "runtime" | "logical";

/** How serious the problem is. */
export type Severity = "error" | "warning" | "info";

/** Overall health rating for the submitted code. */
export type Quality = "good" | "fair" | "poor";

/** A single code problem identified during analysis. */
export interface Issue {
  /** Unique identifier within this analysis response. */
  id: number;
  type: IssueType;
  severity: Severity;
  /** First line of the affected code range (1-indexed). */
  line_start: number;
  /** Last line of the affected code range (inclusive, 1-indexed). */
  line_end: number;
  /** Short human-readable title shown in the issue list. */
  title: string;
  /** Full explanation of what the problem is. */
  description: string;
  /** A corrected code snippet that resolves the issue. */
  fix_code: string;
  /** Why this is a problem and how the fix resolves it. */
  explanation: string;
}

/** The full analysis response returned by the AI model. */
export interface AnalysisResult {
  /** One-sentence summary of the code's overall state. */
  summary: string;
  /** Language the model detected (may differ from user's selection). */
  language_detected: string;
  overall_quality: Quality;
  /** All detected issues; empty array when the code is clean. */
  issues: Issue[];
  /** A fully corrected and improved version of the submitted code. */
  optimized_code: string;
  /** High-level improvement suggestions beyond the specific issues. */
  improvements: string[];
}

/** An OpenAI-compatible chat message. */
export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** Validated payload accepted by POST /api/analyze. */
export interface AnalyzeRequest {
  code: string;
  language: string;
  /** When true, the response includes a fully optimised code version. */
  includeOptimized: boolean;
}
