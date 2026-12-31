import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Flame, Zap, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { flashSaleApi } from "../api/flashSaleApi";
import { productApi } from "../api/productApi";
import { useAuth } from "../context/AuthContext";
import { useFlashStockStream } from "../hooks/useFlashStockStream";
import { CATEGORY_LABELS } from "../utils/constants";
import CategoryStrip from "../components/home/CategoryStrip";
import HeroDealBanner from "../components/home/HeroDealBanner";
import FlashSaleCard from "../components/flash/FlashSaleCard";
import LiveFeedPill from "../components/flash/LiveFeedPill";
import ProductCard from "../components/product/ProductCard";
import ProductRail from "../components/product/ProductRail";
import Button from "../components/common/Button";
import { ProductCardSkeleton, Skeleton } from "../components/common/Skeleton";

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState("");
  const [sales, setSales] = useState([]);
  const [offers, setOffers] = useState([]);
  const [explore, setExplore] = useState([]);
  const [trending, setTrending] = useState([]);
  const [recent, setRecent] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [exploreLoading, setExploreLoading] = useState(true);
  const [flashTones, setFlashTones] = useState({});
  const flashTimers = useRef({});

  const refreshSalesSilent = useCallback(() => {
    flashSaleApi
      .list()
      .then((res) => setSales(res.sales || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timers = flashTimers.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const pulseCard = useCallback((saleId, tone) => {
    clearTimeout(flashTimers.current[saleId]);
    setFlashTones((prev) => ({ ...prev, [saleId]: tone }));
    flashTimers.current[saleId] = setTimeout(() => {
      setFlashTones((prev) => {
        const next = { ...prev };
        delete next[saleId];
        return next;
      });
    }, 950);
  }, []);

  const handleStockEvent = useCallback(
    ({ saleId, remainingStock, reason }) => {
      if (reason === "CREATED") {
        refreshSalesSilent();
        return;
      }
      setSales((prev) =>
        prev.map((s) => (s._id === saleId ? { ...s, remainingStock } : s))
      );
      if (reason === "SOLD_OUT") {
        pulseCard(saleId, "sold_out");
      } else if (reason === "RESTOCKED") {
        pulseCard(saleId, "restocked");
        toast.success("A FlashDrop item was just restocked!");
      }
    },
    [refreshSalesSilent, pulseCard]
  );

  const { status: streamStatus } = useFlashStockStream(handleStockEvent);

  useEffect(() => {
    Promise.allSettled([
      flashSaleApi.list(),
      productApi.list({ onOffer: "true", limit: 8, sort: "newest" }),
      productApi.trending(10),
      isAuthenticated ? productApi.recentlyViewed() : Promise.resolve({ products: [] }),
    ]).then(([sRes, oRes, tRes, rRes]) => {
      if (sRes.status === "fulfilled") setSales(sRes.value.sales || []);
      if (oRes.status === "fulfilled") setOffers(oRes.value.products || []);
      if (tRes.status === "fulfilled") setTrending(tRes.value.products || []);
      if (rRes.status === "fulfilled") setRecent(rRes.value.products || []);
      setInitialLoading(false);
    });
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;
    setExploreLoading(true);
    const params = {
      sort: "newest",
      limit: 12,
      ...(selectedCategory ? { category: selectedCategory } : {}),
    };
    productApi
      .list(params)
      .then((res) => active && setExplore(res.products || []))
      .catch(() => active && setExplore([]))
      .finally(() => active && setExploreLoading(false));

    return () => {
      active = false;
    };
  }, [selectedCategory]);

  const browseUrl = selectedCategory
    ? `/products?category=${selectedCategory}`
    : "/products";

  return (
    <div>
      <CategoryStrip active={selectedCategory} onSelect={setSelectedCategory} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5 sm:py-7 space-y-10">
        <HeroDealBanner featuredSale={sales[0]} featuredDeal={offers[0]} />

        {!initialLoading && offers.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-50 flex items-center gap-2">
                  <Flame className="h-5 w-5 text-orange-400" /> Deals &amp; Top Offers
                </h2>
                <p className="text-sm text-zinc-400 mt-0.5">
                  Handpicked discounts available right now
                </p>
              </div>
              <Link
                to="/products?onOffer=true"
                className="inline-flex items-center gap-1 text-xs font-semibold text-orange-400 hover:text-orange-300 shrink-0"
              >
                All offers <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
              {offers.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </section>
        )}

        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-50 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-orange-400" />
                {selectedCategory
                  ? `${CATEGORY_LABELS[selectedCategory]} Products`
                  : "Explore Products"}
              </h2>
              <p className="text-sm text-zinc-400 mt-0.5">
                Latest arrivals across FlashDrop
              </p>
            </div>
            <Link to={browseUrl}>
              <Button variant="secondary" size="sm">
                Browse All Products <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          {exploreLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : explore.length === 0 ? (
            <div className="obsidian-card rounded-2xl p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-zinc-200">
                No products found in {selectedCategory ? CATEGORY_LABELS[selectedCategory] : "this store"} yet.
              </p>
              {selectedCategory && (
                <Button variant="secondary" size="sm" onClick={() => setSelectedCategory("")}>
                  Show All Categories
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
              {explore.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}

          {explore.length > 0 && (
            <div className="flex justify-center pt-2">
              <Link to={browseUrl}>
                <Button variant="secondary">
                  Browse All Products <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          )}
        </section>

        {(initialLoading || sales.length > 0) && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-50 flex items-center gap-2">
                    <Zap className="h-5 w-5 text-orange-400 fill-current" /> Live Flash Drops
                  </h2>
                  <LiveFeedPill status={streamStatus} />
                </div>
                <p className="text-sm text-zinc-400">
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
              {initialLoading
                ? Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-80 w-full rounded-2xl" />
                  ))
                : sales.slice(0, 3).map((sale) => (
                    <Link key={sale._id} to="/flash-sales">
                      <FlashSaleCard
                        sale={sale}
                        compact
                        flashTone={flashTones[sale._id] || null}
                      />
                    </Link>
                  ))}
            </div>
          </section>
        )}

        <ProductRail
          title="Trending Now"
          subtitle="Most purchased items across FlashDrop"
          products={trending}
          loading={initialLoading}
          viewAllTo="/products"
        />

        {isAuthenticated && (
          <ProductRail
            title="Recently Viewed"
            subtitle="Pick up right where you left off"
            products={recent}
            loading={initialLoading}
          />
        )}
      </div>
    </div>
  );
}
