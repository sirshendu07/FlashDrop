import { useRef } from "react";

export default function OtpInput({ value = "", onChange, length = 6, disabled = false }) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length }, (_, i) => value[i] || "");

  const focusIndex = (idx) => {
    inputsRef.current[Math.max(0, Math.min(length - 1, idx))]?.focus();
  };

  const handleChange = (idx, e) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) {
      const next = [...digits];
      next[idx] = "";
      onChange(next.join(""));
      return;
    }
    const next = [...digits];
    raw.split("").forEach((ch, offset) => {
      if (idx + offset < length) next[idx + offset] = ch;
    });
    onChange(next.join(""));
    focusIndex(idx + raw.length);
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      focusIndex(idx - 1);
    } else if (e.key === "ArrowLeft") {
      focusIndex(idx - 1);
    } else if (e.key === "ArrowRight") {
      focusIndex(idx + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    focusIndex(Math.min(pasted.length, length - 1));
  };

  return (
    <div className="flex items-center justify-between gap-2 sm:gap-3" onPaste={handlePaste}>
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => (inputsRef.current[idx] = el)}
          type="text"
          inputMode="numeric"
          maxLength={1}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(idx, e)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          className="h-12 w-11 sm:h-14 sm:w-12 rounded-xl bg-[#0C0C0E] border border-white/15 text-center font-mono text-xl font-bold text-zinc-50 tabular-nums outline-none transition-colors focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
          aria-label={`OTP digit ${idx + 1}`}
        />
      ))}
    </div>
  );
}
