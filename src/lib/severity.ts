export type Severity = "info" | "low" | "medium" | "high" | "critical";

export function tierFromLevel(level: number | null | undefined): Severity {
  const l = level ?? 0;
  if (l >= 15) return "critical";
  if (l >= 12) return "high";
  if (l >= 8) return "medium";
  if (l >= 4) return "low";
  return "info";
}

export const severityLabel: Record<Severity, string> = {
  info: "Info",
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const severityToken: Record<Severity, string> = {
  info: "bg-sev-info/15 text-sev-info border-sev-info/30",
  low: "bg-sev-low/15 text-sev-low border-sev-low/30",
  medium: "bg-sev-medium/15 text-sev-medium border-sev-medium/30",
  high: "bg-sev-high/15 text-sev-high border-sev-high/30",
  critical: "bg-sev-critical/15 text-sev-critical border-sev-critical/40",
};

export const severityDot: Record<Severity, string> = {
  info: "bg-sev-info",
  low: "bg-sev-low",
  medium: "bg-sev-medium",
  high: "bg-sev-high",
  critical: "bg-sev-critical",
};

export const statusToken: Record<string, string> = {
  new: "bg-status-new/15 text-status-new border-status-new/30",
  triaged: "bg-status-triaged/15 text-status-triaged border-status-triaged/30",
  investigating:
    "bg-status-investigating/15 text-status-investigating border-status-investigating/30",
  contained: "bg-status-contained/15 text-status-contained border-status-contained/30",
  eradicated: "bg-status-contained/15 text-status-contained border-status-contained/30",
  recovered: "bg-status-resolved/15 text-status-resolved border-status-resolved/30",
  closed_resolved: "bg-status-resolved/15 text-status-resolved border-status-resolved/30",
  closed_false_positive: "bg-muted text-muted-foreground border-border",
};

export function formatStatus(s: string) {
  return s
    .split("_")
    .map((p) => p[0]?.toUpperCase() + p.slice(1))
    .join(" ");
}
