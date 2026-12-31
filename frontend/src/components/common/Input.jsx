import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const Input = forwardRef(function Input(
  { label, error, type = "text", className = "", hint, ...props },
  ref
) {
  const [showPwd, setShowPwd] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword && showPwd ? "text" : type;

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-medium text-zinc-300 tracking-wide">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          type={resolvedType}
          className={`w-full rounded-xl bg-[#0C0C0E] border px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition-colors ${
            error
              ? "border-rose-500/60 focus:border-rose-500"
              : "border-white/10 focus:border-orange-500/70"
          } ${isPassword ? "pr-10" : ""} ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPwd((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
            aria-label={showPwd ? "Hide password" : "Show password"}
          >
            {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {hint && !error && <p className="text-[11px] text-zinc-500">{hint}</p>}
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
});

export default Input;
