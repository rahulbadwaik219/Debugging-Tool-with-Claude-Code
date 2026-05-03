/**
 * Badge components for labelling issues.
 *
 * {@link SeverityBadge} reflects urgency (error › warning › info).
 * {@link TypeBadge} reflects the category of the problem.
 *
 * Both are purely presentational: they accept a typed prop and render a
 * styled `<span>` — no state, no side effects.
 */

import type { IssueType, Severity } from "../types/analysis";

/** Tailwind class strings keyed by severity level. */
const SEVERITY_STYLES: Record<Severity, string> = {
  error: "bg-red-500/20 text-red-300 border border-red-500/40",
  warning: "bg-amber-500/20 text-amber-300 border border-amber-500/40",
  info: "bg-blue-500/20 text-blue-300 border border-blue-500/40",
};

/** Tailwind class strings keyed by issue type. */
const TYPE_STYLES: Record<IssueType, string> = {
  syntax: "bg-purple-500/20 text-purple-300 border border-purple-500/40",
  runtime: "bg-orange-500/20 text-orange-300 border border-orange-500/40",
  logical: "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40",
};

/** Base classes shared by all badge variants. */
const BASE =
  "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium uppercase tracking-wide";

/**
 * Renders a coloured pill showing the issue severity (error / warning / info).
 *
 * @param severity - One of the three severity levels defined in the analysis schema.
 */
export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className={`${BASE} ${SEVERITY_STYLES[severity]}`}>{severity}</span>
  );
}

/**
 * Renders a coloured pill showing the issue type (syntax / runtime / logical).
 *
 * @param type - One of the three issue types defined in the analysis schema.
 */
export function TypeBadge({ type }: { type: IssueType }) {
  return <span className={`${BASE} ${TYPE_STYLES[type]}`}>{type}</span>;
}
