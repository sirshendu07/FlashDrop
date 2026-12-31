import { useEffect } from "react";
import { Link } from "react-router-dom";
import { X, ShoppingBag, ArrowRight, Trash2 } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { formatINR } from "../../utils/currency";
import Button from "../common/Button";
import CartItemRow from "./CartItemRow";

export default function CartDrawer() {
  const { cart, isDrawerOpen, closeDrawer, updateItem, removeItem, clear } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeDrawer();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const hasStockIssue = cart.items.some((i) => !i.inStock);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm" onClick={closeDrawer}>
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0E0E11] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-orange-400" />
            <h2 className="text-base font-bold text-zinc-50">Your Cart</h2>
            <span className="rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-xs text-zinc-300 tabular-nums">
              {cart.itemCount}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {cart.items.length > 0 && (
              <button
                type="button"
                onClick={clear}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
            <button
              type="button"
              onClick={closeDrawer}
              className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-white/10"
              aria-label="Close cart"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-zinc-900 text-zinc-500">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-zinc-200">Your cart is empty</p>
              <p className="mt-1 text-xs text-zinc-500 max-w-xs">
                Explore trending gear or jump into a live Flash Drop before stock runs out.
              </p>
              <Link to="/products" onClick={closeDrawer} className="mt-5">
                <Button size="sm">Browse Products</Button>
              </Link>
            </div>
          ) : (
            cart.items.map((item) => (
              <CartItemRow
                key={item.productId}
                item={item}
                onUpdate={updateItem}
                onRemove={removeItem}
                onNavigate={closeDrawer}
              />
            ))
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="border-t border-white/8 bg-[#111114] p-5 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-400">Subtotal</span>
              <span className="font-mono text-lg font-bold text-zinc-50 tabular-nums">
                {formatINR(cart.subtotalPaise)}
              </span>
            </div>
            {hasStockIssue && (
              <p className="text-xs text-rose-400">
                Adjust out-of-stock quantities before checking out.
              </p>
            )}
            <Link to="/checkout" onClick={closeDrawer} className="block">
              <Button disabled={hasStockIssue} className="w-full" size="lg">
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
