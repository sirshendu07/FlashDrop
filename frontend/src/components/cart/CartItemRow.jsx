import { Minus, Plus, Trash2, AlertTriangle } from "lucide-react";
import { Link } from "react-router-dom";
import { formatINR } from "../../utils/currency";
import { MAX_CART_QTY } from "../../utils/constants";

export default function CartItemRow({ item, onUpdate, onRemove, onNavigate }) {
  const maxQty = Math.min(item.stock, MAX_CART_QTY);

  return (
    <div className="flex gap-3 rounded-xl border border-white/8 bg-[#16161A] p-3">
      <Link
        to={`/products/${item.productId}`}
        onClick={onNavigate}
        className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-zinc-900"
      >
        <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
      </Link>

      <div className="flex flex-1 flex-col min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">{item.brand}</p>
            <Link
              to={`/products/${item.productId}`}
              onClick={onNavigate}
              className="line-clamp-1 text-sm font-semibold text-zinc-100 hover:text-orange-300"
            >
              {item.name}
            </Link>
          </div>
          <button
            type="button"
            onClick={() => onRemove(item.productId)}
            className="text-zinc-500 hover:text-rose-400 p-1"
            aria-label="Remove item"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {!item.inStock && (
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-rose-400">
            <AlertTriangle className="h-3 w-3" />
            {item.stock === 0 ? "Out of stock" : `Only ${item.stock} available`}
          </p>
        )}

        <div className="mt-auto pt-2 flex items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-lg border border-white/10 bg-zinc-950">
            <button
              type="button"
              onClick={() => onUpdate(item.productId, item.qty - 1)}
              className="flex h-7 w-7 items-center justify-center text-zinc-400 hover:text-white"
              aria-label="Decrease quantity"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="w-7 text-center font-mono text-xs font-semibold text-zinc-100 tabular-nums">
              {item.qty}
            </span>
            <button
              type="button"
              disabled={item.qty >= maxQty}
              onClick={() => onUpdate(item.productId, item.qty + 1)}
              className="flex h-7 w-7 items-center justify-center text-zinc-400 hover:text-white disabled:opacity-30"
              aria-label="Increase quantity"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <span className="font-mono text-sm font-bold text-zinc-50 tabular-nums">
            {formatINR(item.lineTotalPaise)}
          </span>
        </div>
      </div>
    </div>
  );
}
