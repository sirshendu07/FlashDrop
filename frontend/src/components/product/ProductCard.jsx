import { Link } from "react-router-dom";
import { Plus, Flame } from "lucide-react";
import { formatINR, calcDiscountPct } from "../../utils/currency";
import { useCart } from "../../context/CartContext";

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const discount = calcDiscountPct(product.mrpPaise, product.pricePaise);
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  return (
    <div className="group obsidian-card obsidian-card-hover rounded-2xl p-3 flex flex-col">
      <Link
        to={`/products/${product._id}`}
        className="relative aspect-square w-full overflow-hidden rounded-xl bg-zinc-900"
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
          {product.offer?.label ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-zinc-950">
              <Flame className="h-3 w-3" /> {product.offer.label}
            </span>
          ) : discount > 0 ? (
            <span className="rounded-full bg-orange-500 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-950 tabular-nums">
              -{discount}%
            </span>
          ) : null}
        </div>
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/65 backdrop-blur-[2px]">
            <span className="rounded-full border border-rose-500/40 bg-rose-500/20 px-3 py-1 text-[11px] font-semibold text-rose-300">
              Out of stock
            </span>
          </div>
        )}
      </Link>

      <div className="mt-3 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 truncate">
            {product.brand}
          </span>
          {lowStock && (
            <span className="font-mono text-[10px] font-semibold text-rose-400 tabular-nums shrink-0">
              {product.stock} left
            </span>
          )}
        </div>

        <Link
          to={`/products/${product._id}`}
          className="mt-1 line-clamp-2 text-sm font-semibold text-zinc-100 group-hover:text-orange-300 transition-colors"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-3 flex items-end justify-between gap-2">
          <div>
            <p className="font-mono text-base font-bold text-zinc-50 tabular-nums">
              {formatINR(product.pricePaise)}
            </p>
            {product.mrpPaise > product.pricePaise && (
              <p className="font-mono text-xs text-zinc-500 line-through tabular-nums">
                {formatINR(product.mrpPaise)}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addItem(product._id, 1)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-200 hover:border-orange-500 hover:bg-orange-500 hover:text-zinc-950 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            aria-label={`Add ${product.name} to cart`}
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
