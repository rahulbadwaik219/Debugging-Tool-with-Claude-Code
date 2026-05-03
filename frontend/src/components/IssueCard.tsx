/**
 * IssueCard — collapsible card displaying a single detected code issue.
 *
 * Collapsed view: severity badge, type badge, line-number button, and title.
 * Expanded view: adds description, suggested fix code, and explanation.
 *
 * The line-number button calls `onLineClick` so the parent (App) can scroll
 * the Monaco editor to the affected line.
 */

import { useState } from "react";
import { ChevronDown, ChevronRight, MapPin, Wrench } from "lucide-react";
import type { Issue } from "../types/analysis";
import { SeverityBadge, TypeBadge } from "./Badge";

interface Props {
  /** The issue to display. */
  issue: Issue;
  /**
   * Called with the issue's starting line number when the user clicks the
   * line-number button.  Optional — omit when editor integration is not needed.
   */
  onLineClick?: (line: number) => void;
}

/**
 * Renders a single issue as an expandable card.
 *
 * @param issue - The issue data from the analysis result.
 * @param onLineClick - Optional callback invoked when the line-number badge is clicked.
 */
export function IssueCard({ issue, onLineClick }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-white/10 bg-white/5 overflow-hidden">
      {/* ── Collapsed header (always visible) ── */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-start gap-3 p-4 text-left hover:bg-white/5 transition-colors"
        aria-expanded={expanded}
      >
        {/* Chevron indicates collapsed/expanded state */}
        <span className="mt-0.5 text-white/40">
          {expanded ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
        </span>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <SeverityBadge severity={issue.severity} />
            <TypeBadge type={issue.type} />

            {/* Clicking the line number scrolls the editor to that line */}
            <button
              onClick={(e) => {
                e.stopPropagation(); // prevent toggling the card expand/collapse
                onLineClick?.(issue.line_start);
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs text-white/50 hover:text-white/80 hover:bg-white/10 transition-colors"
            >
              <MapPin className="w-3 h-3" />
              Line {issue.line_start}
              {issue.line_end !== issue.line_start && `–${issue.line_end}`}
            </button>
          </div>
          <p className="text-sm font-medium text-white/90">{issue.title}</p>
        </div>
      </button>

      {/* ── Expanded body ── */}
      {expanded && (
        <div className="px-4 pb-4 space-y-4 border-t border-white/10 pt-4">
          <p className="text-sm text-white/70">{issue.description}</p>

          {issue.fix_code && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Wrench className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wide">
                  Fix
                </span>
              </div>
              <pre className="text-xs bg-black/40 border border-white/10 rounded p-3 overflow-x-auto text-emerald-300 font-mono leading-relaxed whitespace-pre-wrap">
                {issue.fix_code}
              </pre>
            </div>
          )}

          {issue.explanation && (
            <div className="text-sm text-white/60 bg-white/5 rounded p-3 border border-white/10 leading-relaxed">
              {issue.explanation}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
