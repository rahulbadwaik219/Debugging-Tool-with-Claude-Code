export type IssueType = "syntax" | "runtime" | "logical";
export type Severity = "error" | "warning" | "info";
export type Quality = "good" | "fair" | "poor";

export interface Issue {
  id: number;
  type: IssueType;
  severity: Severity;
  line_start: number;
  line_end: number;
  title: string;
  description: string;
  fix_code: string;
  explanation: string;
}

export interface AnalysisResult {
  summary: string;
  language_detected: string;
  overall_quality: Quality;
  issues: Issue[];
  optimized_code: string;
  improvements: string[];
}

export interface AnalysisState {
  status: "idle" | "analyzing" | "done" | "error";
  streamBuffer: string;
  result: AnalysisResult | null;
  error: string | null;
}
