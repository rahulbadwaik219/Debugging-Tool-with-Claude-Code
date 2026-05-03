/**
 * SummaryBar — the header strip shown above the issues/optimized tabs once an
 * analysis completes.
 *
 * Displays:
 *   - Overall quality badge (good / fair / poor)
 *   - Detected language
 *   - One-sentence summary from the model
 *   - Per-severity issue counts (errors, warnings, suggestions)
 *
 * Purely presentational: all data is passed via props.
 */

import { AlertCircle, CheckCircle2, TriangleAlert } from "lucide-react";
import type { AnalysisResult } from "../types/analysis";
import { QualityBadge } from "./QualityBadge";
import { countIssuesBySeverity } from "../utils/issueCounts";

interface Props {
  /** The completed analysis result to summarise. */
  result: AnalysisResult;
}

/**
 * Renders a summary strip for a completed analysis result.
 *
 * @param result - The full {@link AnalysisResult} returned by the backend.
 */
export function SummaryBar({ result }: Props) {
  const { errors, warnings, infos } = countIssuesBySeverity(result.issues);

  return (
    <div className="px-5 py-4 border-b border-white/10 bg-white/[0.02] space-y-3">
      {/* Quality badge + language label */}
      <div className="flex items-center justify-between">
        <QualityBadge quality={result.overall_quality} />
        <span className="text-xs text-white/40 capitalize">
          {result.language_detected}
        </span>
      </div>

      {/* One-sentence model summary */}
      <p className="text-sm text-white/60">{result.summary}</p>

      {/* Per-severity counts */}
      <div className="flex gap-4">
        {errors > 0 && (
          <div className="flex items-center gap-1.5 text-sm">
            <AlertCircle className="w-4 h-4 text-red-400" />
            <span className="font-semibold text-red-400">{errors}</span>
            <span className="text-white/40">error{errors !== 1 ? "s" : ""}</span>
          </div>
        )}
        {warnings > 0 && (
          <div className="flex items-center gap-1.5 text-sm">
            <TriangleAlert className="w-4 h-4 text-amber-400" />
            <span className="font-semibold text-amber-400">{warnings}</span>
            <span className="text-white/40">
              warning{warnings !== 1 ? "s" : ""}
            </span>
          </div>
        )}
        {infos > 0 && (
          <div className="flex items-center gap-1.5 text-sm">
            <CheckCircle2 className="w-4 h-4 text-blue-400" />
            <span className="font-semibold text-blue-400">{infos}</span>
            <span className="text-white/40">
              suggestion{infos !== 1 ? "s" : ""}
            </span>
          </div>
        )}
        {result.issues.length === 0 && (
          <div className="flex items-center gap-1.5 text-sm text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            No issues detected
          </div>
        )}
      </div>
    </div>
  );
}
