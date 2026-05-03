/**
 * QualityBadge — renders the overall code quality rating as a pill badge
 * with a coloured indicator dot.
 *
 * Purely presentational: accepts a {@link Quality} value and returns JSX.
 */

import type { Quality } from "../types/analysis";

/** Visual style tokens for each quality rating. */
const STYLES: Record<Quality, { bg: string; text: string; dot: string }> = {
  good: {
    bg: "bg-emerald-500/15 border border-emerald-500/30",
    text: "text-emerald-300",
    dot: "bg-emerald-400",
  },
  fair: {
    bg: "bg-amber-500/15 border border-amber-500/30",
    text: "text-amber-300",
    dot: "bg-amber-400",
  },
  poor: {
    bg: "bg-red-500/15 border border-red-500/30",
    text: "text-red-300",
    dot: "bg-red-400",
  },
};

/** Human-readable label for each quality value. */
const LABELS: Record<Quality, string> = {
  good: "No issues",
  fair: "Warnings found",
  poor: "Errors found",
};

/**
 * Displays the overall analysis quality as a labelled colour pill.
 *
 * @param quality - The quality rating returned by the AI analysis.
 */
export function QualityBadge({ quality }: { quality: Quality }) {
  const s = STYLES[quality];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold capitalize ${s.bg} ${s.text}`}
    >
      <span className={`w-2 h-2 rounded-full ${s.dot}`} />
      {LABELS[quality]}
    </span>
  );
}
