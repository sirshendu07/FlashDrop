import { Clock } from "lucide-react";
import { useCountdown } from "../../hooks/useCountdown";

export default function CountdownBadge({
  targetDate,
  prefix = "",
  includeHours = true,
  tone = "rose",
  className = "",
}) {
  const { formatted, expired } = useCountdown(targetDate, { includeHours });
  const styles =
    tone === "orange"
      ? "bg-orange-500/15 text-orange-400 border-orange-500/30"
      : "bg-rose-500/15 text-rose-400 border-rose-500/30";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${styles} ${className}`}
    >
      <Clock className="h-3.5 w-3.5 shrink-0" />
      <span>
        {expired ? "00:00" : `${prefix ? `${prefix} ` : ""}${formatted}`}
      </span>
    </span>
  );
}
