import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Zap, ArrowRight, Flame } from "lucide-react";
import { flashSaleApi } from "../api/flashSaleApi";
import { productApi } from "../api/productApi";
import { useAuth } from "../context/AuthContext";
import { CATEGORIES, CATEGORY_LABELS } from "../utils/constants";
import { useCountdown } from "../hooks/useCountdown";
import FlashSaleCard from "../components/flash/FlashSaleCard";
import ProductRail from "../components/product/ProductRail";
import Button from "../components/common/Button";
import Badge from "../components/common/Badge";
import { Skeleton } from "../components/common/Skeleton";

function HeroClock({ targetDate }) {
  const { hours, minutes, seconds, days } = useCountdown(targetDate);
  const totalHrs = String(days * 24 + hours).padStart(2, "0");
  const cells = [
    { label: "HRS", val: totalHrs },
    { label: "MIN", val: String(minutes).padStart(2, "0") },
    { label: "SEC", val: String(seconds).padStart(2, "0") },
  ];
  return (
    <div className="flex items-center gap-2">
      {cells.map((c, i) => (
        <div key={c.label} className="flex items-center gap-2">
          <div className="rounded-xl border border-white/10 bg-zinc-950/90 px-3 py-2 text-center min-w-14">
            <p className="font-mono text-2xl font-bold text-orange-400 tabular-nums leading-none">
              {c.val}
            </p>
            <p className="text-[9px] font-semibold tracking-widest text-zinc-500 mt-1">
              {c.label}
            </p>
          </div>
          {i < 2 && <span className="font-mono text-lg text-zinc-600">:</span>}
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const [sales, setSales] = useState([]);
  const [trending, setTrending] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      flashSaleApi.list(),
      productApi.trending(10),
      isAuthenticated ? productApi.recentlyViewed() : Promise.resolve({ products: [] }),
    ]).then(([sRes, tRes, rRes]) => {
      if (sRes.status === "fulfilled") setSales(sRes.value.sales || []);
      if (tRes.status === "fulfilled") setTrending(tRes.value.products || []);
      if (rRes.status === "fulfilled") setRecent(rRes.value.products || []);
      setLoading(false);
    });
  }, [isAuthenticated]);

  const featuredSale = sales[0];
  const heroTarget = featuredSale
    ? new Date(featuredSale.startsAt) > new Date()
      ? featuredSale.startsAt
      : featuredSale.endsAt
    : null;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-10 space-y-12">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#111114] p-7 sm:p-12">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-orange-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-rose-500/10 blur-3xl" />

        <div className="relative grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <Badge tone="orange" pulse>
              {sales.length > 0 ? `${sales.length} Active & Upcoming Drops` : "Zero-Oversell Drop Engine"}
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05] text-zinc-50">
              Limited drops.{" "}
              <span className="bg-gradient-to-r from-orange-400 to-amber-300 bg-clip-text text-transparent">
                Atomic speed.
              </span>
            </h1>
            <p className="max-w-xl text-sm sm:text-base text-zinc-400">
              Compete for high-demand flash releases backed by Redis atomic inventory locks,
              instant 2-minute checkout holds, and restock waitlist alerts.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/flash-sales">
                <Button size="lg">
                  <Zap className="h-4 w-4 fill-current" /> Enter Drop Arena
                </Button>
              </Link>
              <Link to="/products">
                <Button variant="secondary" size="lg">
                  Explore Catalog <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-start lg:items-end justify-center gap-3">
            {heroTarget ? (
              <div className="glass-panel rounded-2xl p-5 space-y-3 w-full max-w-sm">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-orange-400">
                    <Flame className="h-3.5 w-3.5" />
                    {new Date(featuredSale.startsAt) > new Date() ? "Next Drop Starts In" : "Featured Drop Ends In"}
                  </span>
                </div>
                <p className="text-sm font-bold text-zinc-100 truncate">
                  {featuredSale.productId?.name}
                </p>
                <HeroClock targetDate={heroTarget} />
              </div>
            ) : (
              <div className="glass-panel rounded-2xl p-6 max-w-sm w-full space-y-2 text-left">
                <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
                  Engine Ready
                </p>
                <p className="text-lg font-bold text-zinc-100">
                  No live drop right now
                </p>
                <p className="text-xs text-zinc-400">
                  Browse the curated catalog or launch a drop from the Seller Studio.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <Link
          to="/products"
          className="shrink-0 rounded-full border border-orange-500/40 bg-orange-500/15 px-4 py-2 text-xs font-semibold text-orange-300"
        >
          All
        </Link>
        {CATEGORIES.map((cat) => (
          <Link
            key={cat}
            to={`/products?category=${cat}`}
            className="shrink-0 rounded-full border border-white/10 bg-[#111114] px-4 py-2 text-xs font-medium text-zinc-300 hover:border-orange-500/40 hover:text-white transition-colors"
          >
            {CATEGORY_LABELS[cat]}
          </Link>
        ))}
      </section>

      {(loading || sales.length > 0) && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-50 flex items-center gap-2">
                <Zap className="h-5 w-5 text-orange-400 fill-current" /> Live Flash Drops
              </h2>
              <p className="text-sm text-zinc-400 mt-0.5">
                Limit 1 per user • 2-minute payment hold on claim
              </p>
            </div>
            <Link
              to="/flash-sales"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-400 hover:text-orange-300 shrink-0"
            >
              Open Arena <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {loading
              ? Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-80 w-full rounded-2xl" />
                ))
              : sales.slice(0, 3).map((sale) => (
                  <Link key={sale._id} to="/flash-sales">
                    <FlashSaleCard sale={sale} compact />
                  </Link>
                ))}
          </div>
        </section>
      )}

      <ProductRail
        title="Trending Now"
        subtitle="Most purchased items across FlashDrop"
        products={trending}
        loading={loading}
        viewAllTo="/products"
      />

      {isAuthenticated && (
        <ProductRail
          title="Recently Viewed"
          subtitle="Pick up right where you left off"
          products={recent}
          loading={loading}
        />
      )}
    </div>
  );
}
