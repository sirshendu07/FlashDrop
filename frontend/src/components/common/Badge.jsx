const TONES = {
  neutral: "bg-zinc-800/80 text-zinc-300 border-white/10",
  orange: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  emerald: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  rose: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  amber: "bg-amber-500/15 text-amber-400 border-amber-500/30",
};

export default function Badge({
  children,
  tone = "neutral",
  pulse = false,
  className = "",
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${TONES[tone]} ${className}`}
    >
      {pulse && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-current" />
        </span>
      )}
      {children}
    </span>
  );
}
