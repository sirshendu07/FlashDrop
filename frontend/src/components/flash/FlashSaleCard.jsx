import { Zap, Bell } from "lucide-react";
import { formatINR, calcDiscountPct } from "../../utils/currency";
import { useCountdown } from "../../hooks/useCountdown";
import Badge from "../common/Badge";
import Button from "../common/Button";

export default function FlashSaleCard({
  sale,
  onClaim,
  onWaitlist,
  waitlistLoading = false,
  compact = false,
  flashTone = null,
}) {
  const now = Date.now();
  const startMs = new Date(sale.startsAt).getTime();
  const endMs = new Date(sale.endsAt).getTime();
  const isUpcoming = now < startMs;
  const isEnded = now >= endMs;
  const isSoldOut = !isUpcoming && !isEnded && sale.remainingStock <= 0;
  const isLive = !isUpcoming && !isEnded && sale.remainingStock > 0;

  const timerTarget = isUpcoming ? sale.startsAt : sale.endsAt;
  const { formatted } = useCountdown(timerTarget);

  const product = sale.productId || {};
  const discount = calcDiscountPct(product.mrpPaise, sale.flashPricePaise);
  const stockPct =
    sale.totalStock > 0
      ? Math.max(0, Math.min(100, Math.round((sale.remainingStock / sale.totalStock) * 100)))
      : 0;

  const flashClass =
    flashTone === "sold_out"
      ? "animate-flash-rose"
      : flashTone === "restocked"
        ? "animate-flash-emerald"
        : "";

  return (
    <div className={`obsidian-card obsidian-card-hover rounded-2xl p-4 flex flex-col gap-3 ${flashClass}`}>
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-zinc-900">
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover"
        />
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          {isLive && (
            <Badge tone="orange" pulse>
              LIVE NOW
            </Badge>
          )}
          {isUpcoming && <Badge tone="amber">UPCOMING</Badge>}
          {isSoldOut && <Badge tone="rose">SOLD OUT</Badge>}
          {isEnded && <Badge tone="neutral">ENDED</Badge>}
        </div>
        {discount > 0 && (
          <span className="absolute top-2.5 right-2.5 rounded-full bg-rose-500 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
            -{discount}%
          </span>
        )}
      </div>

      <div className="space-y-1">
        <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          {product.brand}
        </p>
        <h3 className="line-clamp-1 text-base font-bold text-zinc-50">{product.name}</h3>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-xl font-bold text-orange-400 tabular-nums">
            {formatINR(sale.flashPricePaise)}
          </span>
          {product.mrpPaise > sale.flashPricePaise && (
            <span className="font-mono text-xs text-zinc-500 line-through tabular-nums">
              {formatINR(product.mrpPaise)}
            </span>
          )}
        </div>
        {!isEnded && (
          <span className="font-mono text-xs font-semibold text-zinc-300 tabular-nums rounded-lg bg-zinc-900 border border-white/10 px-2 py-1">
            {isUpcoming ? "IN " : ""}
            {formatted}
          </span>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
          <span className={isSoldOut ? "text-rose-400" : "text-zinc-400"}>
            {sale.remainingStock} / {sale.totalStock} left
          </span>
          <span className="text-zinc-500">{stockPct}% remaining</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${
              stockPct <= 25
                ? "bg-rose-500"
                : "bg-gradient-to-r from-orange-500 to-amber-400"
            }`}
            style={{ width: `${stockPct}%` }}
          />
        </div>
      </div>

      {!compact && (
        <div className="pt-1">
          {isLive && (
            <Button onClick={() => onClaim?.(sale)} className="w-full" size="md">
              <Zap className="h-4 w-4 fill-current" /> Claim Now
            </Button>
          )}
          {isSoldOut && (
            <Button
              variant="secondary"
              loading={waitlistLoading}
              onClick={() => onWaitlist?.(sale)}
              className="w-full border-rose-500/30 text-rose-300 hover:bg-rose-500/10"
            >
              <Bell className="h-4 w-4" /> Join Restock Waitlist
            </Button>
          )}
          {isUpcoming && (
            <Button variant="secondary" disabled className="w-full">
              Starts in {formatted}
            </Button>
          )}
          {isEnded && (
            <Button variant="secondary" disabled className="w-full">
              Drop Ended
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
