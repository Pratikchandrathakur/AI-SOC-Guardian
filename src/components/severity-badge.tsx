import { cn } from "@/lib/utils";
import { severityLabel, severityToken, type Severity } from "@/lib/severity";

export function SeverityBadge({ severity, level }: { severity: Severity; level?: number | null }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider",
        severityToken[severity],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {severityLabel[severity]}
      {typeof level === "number" ? ` · L${level}` : ""}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider",
        "bg-muted text-muted-foreground border-border",
      )}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}
