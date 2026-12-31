import { useEffect, useState } from "react";
import { getRemainingMs, splitMs, formatClock } from "../utils/time";

export function useCountdown(targetDate, { includeHours = true } = {}) {
  const [remainingMs, setRemainingMs] = useState(() => getRemainingMs(targetDate));

  useEffect(() => {
    setRemainingMs(getRemainingMs(targetDate));
    if (!targetDate) return undefined;

    const id = setInterval(() => {
      const next = getRemainingMs(targetDate);
      setRemainingMs(next);
      if (next <= 0) clearInterval(id);
    }, 1000);

    return () => clearInterval(id);
  }, [targetDate]);

  return {
    remainingMs,
    expired: Boolean(targetDate) && remainingMs <= 0,
    formatted: formatClock(remainingMs, includeHours),
    ...splitMs(remainingMs),
  };
}
