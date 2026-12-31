import { Link } from "react-router-dom";
import { ArrowRight, Flame, Zap } from "lucide-react";
import { useCountdown } from "../../hooks/useCountdown";
import { calcDiscountPct, formatINR } from "../../utils/currency";
import Badge from "../common/Badge";
import Button from "../common/Button";

function CompactClock({ targetDate }) {
  const { days, hours, minutes, seconds } = useCountdown(targetDate);
  const totalHrs = String(days * 24 + hours).padStart(2, "0");
  return (
    <span className="font-mono text-sm font-bold text-orange-400 tabular-nums">
      {totalHrs}:{String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
    </span>
  );
}

export default function HeroDealBanner({ featuredSale, featuredDeal }) {
  const isSale = Boolean(featuredSale);
  const product = isSale ? featuredSale.productId || {} : featuredDeal;
  const targetDate = isSale
    ? new Date(featuredSale.startsAt) > new Date()
      ? featuredSale.startsAt
      : featuredSale.endsAt
    : product?.offer?.expiresAt;
  const pricePaise = isSale ? featuredSale.flashPricePaise : product?.pricePaise;
  const mrpPaise = product?.mrpPaise;
  const discount = pricePaise && mrpPaise ? calcDiscountPct(mrpPaise, pricePaise) : 0;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#111114] px-5 py-6 sm:px-8 sm:py-7 lg:min-h-[260px] lg:max-h-[320px] flex items-center">
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-orange-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-rose-500/10 blur-3xl" />

      <div className="relative w-full grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3.5">
          <Badge tone="orange" pulse>
            {isSale ? "Live Flash Drop Arena" : "FlashDrop Storefront"}
          </Badge>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-zinc-50">
            Everyday gear &amp;{" "}
            <span className="bg-gradient-to-r from-orange-400 to-amber-300 bg-clip-text text-transparent">
              atomic flash drops.
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-lg">
            Shop curated essentials right below or compete for limited-quantity drops with
            instant 2-minute Redis checkout holds.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link to="/flash-sales">
              <Button size="sm">
                <Zap className="h-3.5 w-3.5 fill-current" /> Flash Drops
              </Button>
            </Link>
            <Link to="/products">
              <Button variant="secondary" size="sm">
                Browse Catalog <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          {product ? (
            <Link
              to={isSale ? "/flash-sales" : `/products/${product._id}`}
              className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-zinc-950/85 p-3.5 hover:border-orange-500/40 transition-colors"
            >
              <div className="relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-xl bg-zinc-900">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {discount > 0 && (
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-rose-500 px-2 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                    -{discount}%
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-orange-400">
                  <Flame className="h-3.5 w-3.5 shrink-0" />
                  <span>{isSale ? "Featured Drop" : "Top Deal"}</span>
                </div>
                <p className="line-clamp-2 text-sm font-bold text-zinc-100">
                  {product.name}
                </p>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-lg font-bold text-zinc-50 tabular-nums">
                    {formatINR(pricePaise)}
                  </span>
                  {mrpPaise > pricePaise && (
                    <span className="font-mono text-xs text-zinc-500 line-through tabular-nums">
                      {formatINR(mrpPaise)}
                    </span>
                  )}
                </div>
                {targetDate && new Date(targetDate) > new Date() && (
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 border border-white/10 px-2 py-0.5 text-[11px] text-zinc-400">
                    <span>
                      {isSale && new Date(featuredSale.startsAt) > new Date()
                        ? "Starts"
                        : "Ends"}
                    </span>
                    <CompactClock targetDate={targetDate} />
                  </div>
                )}
              </div>
            </Link>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-zinc-950/75 p-5 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
                Redis Drop Engine Ready
              </p>
              <p className="text-sm font-bold text-zinc-100">
                Zero-oversell checkout active
              </p>
              <p className="text-xs text-zinc-400">
                New drops and limited deals appear here automatically as sellers launch them.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
