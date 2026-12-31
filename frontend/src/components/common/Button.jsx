import { Loader2 } from "lucide-react";

const VARIANTS = {
  primary:
    "bg-gradient-to-r from-orange-500 to-amber-500 text-zinc-950 font-semibold hover:from-orange-400 hover:to-amber-400 shadow-lg shadow-orange-500/20",
  secondary:
    "bg-zinc-900 text-zinc-100 border border-white/10 hover:bg-zinc-800 hover:border-white/20",
  danger:
    "bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25",
  ghost: "text-zinc-300 hover:text-white hover:bg-white/5",
  emerald:
    "bg-emerald-500 text-zinc-950 font-semibold hover:bg-emerald-400 shadow-lg shadow-emerald-500/20",
};

const SIZES = {
  sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2.5 text-sm rounded-xl gap-2",
  lg: "px-6 py-3 text-sm rounded-xl gap-2",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
