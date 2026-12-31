import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X, Zap, ChevronLeft, ChevronRight, PackageSearch } from "lucide-react";
import { productApi } from "../api/productApi";
import { useDebounce } from "../hooks/useDebounce";
import { SORT_OPTIONS } from "../utils/constants";
import { rupeesToPaise } from "../utils/currency";
import ProductCard from "../components/product/ProductCard";
import FilterSidebar from "../components/product/FilterSidebar";
import { ProductCardSkeleton } from "../components/common/Skeleton";
import EmptyState from "../components/common/EmptyState";
import Button from "../components/common/Button";

const INITIAL_FILTERS = (params) => ({
  category: params.get("category") || "",
  brand: params.get("brand") || "",
  q: params.get("q") || "",
  minPrice: "",
  maxPrice: "",
  onOffer: params.get("onOffer") === "true",
  sort: "newest",
  page: 1,
});

export default function ProductsPage() {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => INITIAL_FILTERS(searchParams));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [data, setData] = useState({ products: [], total: 0, totalPages: 1, fromCache: false });
  const [loading, setLoading] = useState(true);

  const debouncedQ = useDebounce(filters.q, 350);
  const debouncedBrand = useDebounce(filters.brand, 350);

  useEffect(() => {
    const qParam = searchParams.get("q") || "";
    const catParam = searchParams.get("category") || "";
    setFilters((prev) => ({
      ...prev,
      ...(qParam !== prev.q ? { q: qParam, page: 1 } : {}),
      ...(catParam !== prev.category && catParam ? { category: catParam, page: 1 } : {}),
    }));
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {
      page: filters.page,
      limit: 12,
      sort: filters.sort,
      ...(filters.category ? { category: filters.category } : {}),
      ...(debouncedBrand.trim() ? { brand: debouncedBrand.trim() } : {}),
      ...(debouncedQ.trim() ? { q: debouncedQ.trim() } : {}),
      ...(filters.minPrice ? { minPricePaise: rupeesToPaise(filters.minPrice) } : {}),
      ...(filters.maxPrice ? { maxPricePaise: rupeesToPaise(filters.maxPrice) } : {}),
      ...(filters.onOffer ? { onOffer: "true" } : {}),
    };

    productApi
      .list(params)
      .then((res) => active && setData(res))
      .catch(() => active && setData({ products: [], total: 0, totalPages: 1, fromCache: false }))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [filters.category, filters.minPrice, filters.maxPrice, filters.onOffer, filters.sort, filters.page, debouncedQ, debouncedBrand]);

  const resetFilters = () =>
    setFilters({ category: "", brand: "", q: "", minPrice: "", maxPrice: "", onOffer: false, sort: "newest", page: 1 });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50">
              Shop Catalog
            </h1>
            {data.fromCache && !loading && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
                <Zap className="h-3 w-3" /> Cached
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-400 mt-1 font-mono tabular-nums">
            {data.total} products found
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              type="search"
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value, page: 1 }))}
              placeholder="Search products..."
              className="w-full rounded-xl bg-[#111114] border border-white/10 pl-9 pr-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-orange-500/60"
            />
          </div>

          <select
            value={filters.sort}
            onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value, page: 1 }))}
            className="rounded-xl bg-[#111114] border border-white/10 px-3 py-2 text-xs sm:text-sm text-zinc-200 outline-none focus:border-orange-500/60"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#111114] text-zinc-200"
            aria-label="Open filters"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-22 obsidian-card rounded-2xl p-5">
            <FilterSidebar filters={filters} onChange={setFilters} onReset={resetFilters} />
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : data.products.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="No matching products"
              description="Try loosening your search terms, brand filter, or price range."
              actionLabel="Reset Filters"
              onAction={resetFilters}
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {data.products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}

          {data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={filters.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
              <span className="font-mono text-xs text-zinc-400 tabular-nums">
                Page {filters.page} / {data.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={filters.page >= data.totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="h-full w-80 max-w-[85vw] overflow-y-auto border-l border-white/10 bg-[#111114] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end mb-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <FilterSidebar
              filters={filters}
              onChange={(next) => {
                setFilters(next);
                setDrawerOpen(false);
              }}
              onReset={() => {
                resetFilters();
                setDrawerOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
