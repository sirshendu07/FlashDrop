import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Eye, Minus, Plus, ShoppingBag, Flame, Zap } from "lucide-react";
import { productApi } from "../api/productApi";
import { useCart } from "../context/CartContext";
import { formatINR, calcDiscountPct } from "../utils/currency";
import { MAX_CART_QTY } from "../utils/constants";
import Badge from "../components/common/Badge";
import Button from "../components/common/Button";
import CountdownBadge from "../components/common/CountdownBadge";
import { Skeleton } from "../components/common/Skeleton";
import EmptyState from "../components/common/EmptyState";

export default function ProductDetailPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const [state, setState] = useState({ product: null, uniqueViews: 0, fromCache: false });
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    productApi
      .getById(id)
      .then((res) => setState(res))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 grid md:grid-cols-2 gap-8">
        <Skeleton className="aspect-square w-full rounded-3xl" />
        <div className="space-y-4">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    );
  }

  if (notFound || !state.product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          title="Product not found"
          description="This item may have been removed or is no longer available."
          actionLabel="Back to Shop"
          actionTo="/products"
        />
      </div>
    );
  }

  const { product, uniqueViews, fromCache } = state;
  const maxQty = Math.min(product.stock, MAX_CART_QTY);
  const discount = calcDiscountPct(product.mrpPaise, product.pricePaise);
  const hasFutureOfferExpiry =
    product.offer?.expiresAt && new Date(product.offer.expiresAt) > new Date();

  const handleAdd = async () => {
    setAdding(true);
    await addItem(product._id, qty);
    setAdding(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to catalog
      </Link>

      <div className="grid md:grid-cols-2 gap-8 lg:gap-12 items-start">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#111114] aspect-square">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover"
          />
          {product.offer?.label && (
            <span className="absolute top-4 left-4 inline-flex items-center gap-1 rounded-full bg-orange-500 px-3 py-1 text-xs font-bold text-zinc-950">
              <Flame className="h-3.5 w-3.5" /> {product.offer.label}
            </span>
          )}
        </div>

        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">{product.brand}</Badge>
            <Badge tone="neutral">{product.category} / {product.subCategory}</Badge>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300 tabular-nums">
              <Eye className="h-3 w-3 text-orange-400" /> {uniqueViews} unique views
            </span>
            {fromCache && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                <Zap className="h-3 w-3" /> Cached
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-zinc-50">
            {product.name}
          </h1>

          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-mono text-3xl sm:text-4xl font-bold text-zinc-50 tabular-nums">
              {formatINR(product.pricePaise)}
            </span>
            {product.mrpPaise > product.pricePaise && (
              <>
                <span className="font-mono text-lg text-zinc-500 line-through tabular-nums">
                  {formatINR(product.mrpPaise)}
                </span>
                <Badge tone="orange">-{discount}% OFF</Badge>
              </>
            )}
          </div>

          {hasFutureOfferExpiry && (
            <CountdownBadge
              targetDate={product.offer.expiresAt}
              prefix="Offer ends in"
              tone="orange"
            />
          )}

          <p className="text-sm sm:text-base leading-relaxed text-zinc-300">
            {product.description}
          </p>

          <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
            <span
              className={`rounded-lg border px-3 py-1.5 font-semibold ${
                product.stock === 0
                  ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
                  : product.stock <= 5
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
              }`}
            >
              {product.stock === 0
                ? "Out of stock"
                : product.stock <= 5
                  ? `Only ${product.stock} left in stock`
                  : `${product.stock} in stock`}
            </span>
          </div>

          {product.stock > 0 && (
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <div className="inline-flex h-12 items-center justify-between rounded-xl border border-white/10 bg-[#111114] px-2 sm:w-36">
                <button
                  type="button"
                  disabled={qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 disabled:opacity-30"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="font-mono text-base font-bold text-zinc-50 tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  disabled={qty >= maxQty}
                  onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 disabled:opacity-30"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <Button size="lg" loading={adding} onClick={handleAdd} className="flex-1 h-12">
                <ShoppingBag className="h-4 w-4" /> Add to Cart • {formatINR(product.pricePaise * qty)}
              </Button>
            </div>
          )}

          {product.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {product.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg bg-zinc-900 border border-white/8 px-2.5 py-1 text-[11px] text-zinc-400"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
