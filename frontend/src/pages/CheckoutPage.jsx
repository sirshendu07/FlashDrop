import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Ticket, CheckCircle2, CreditCard, ShieldCheck, ShoppingBag, X } from "lucide-react";
import toast from "react-hot-toast";
import { useCart } from "../context/CartContext";
import { couponApi } from "../api/couponApi";
import { orderApi } from "../api/orderApi";
import { formatINR } from "../utils/currency";
import { createIdempotencyKey, getErrorMessage } from "../utils/errors";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";

export default function CheckoutPage() {
  const { cart, resetLocalCart } = useCart();
  const [address, setAddress] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [paying, setPaying] = useState(false);
  const idempotencyRef = useRef(createIdempotencyKey());

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setPreviewing(true);
    try {
      const res = await couponApi.preview(code);
      setAppliedCoupon(res);
      toast.success(`Coupon ${res.code} applied! Saved ${formatINR(res.discountPaise)}`);
    } catch (err) {
      setAppliedCoupon(null);
      toast.error(getErrorMessage(err, "Invalid coupon"));
    } finally {
      setPreviewing(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!address.trim()) return toast.error("Shipping address is required");

    setPlacing(true);
    try {
      const res = await orderApi.checkout(
        {
          shippingAddress: address.trim(),
          ...(appliedCoupon ? { couponCode: appliedCoupon.code } : {}),
        },
        idempotencyRef.current
      );
      setCreatedOrder(res.order);
      resetLocalCart();
      idempotencyRef.current = createIdempotencyKey();
      toast.success(res.replayed ? "Order retrieved safely." : "Order placed! Complete payment.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Checkout failed"));
    } finally {
      setPlacing(false);
    }
  };

  const handlePayNow = async () => {
    if (!createdOrder) return;
    setPaying(true);
    try {
      const res = await orderApi.pay(createdOrder._id);
      setCreatedOrder(res.order);
      toast.success("Payment successful!");
    } catch (err) {
      toast.error(getErrorMessage(err, "Payment failed"));
    } finally {
      setPaying(false);
    }
  };

  if (createdOrder) {
    const isPaid = createdOrder.status === "PAID";
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="obsidian-card rounded-3xl p-7 text-center space-y-5">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border ${
              isPaid
                ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
                : "border-orange-500/30 bg-orange-500/15 text-orange-400"
            }`}
          >
            {isPaid ? <CheckCircle2 className="h-8 w-8" /> : <CreditCard className="h-8 w-8" />}
          </div>

          <div>
            <h1 className="text-2xl font-bold text-zinc-50">
              {isPaid ? "Order Paid & Confirmed!" : "Order Created — Complete Payment"}
            </h1>
            <p className="font-mono text-xs text-zinc-500 mt-1">
              #{createdOrder._id.slice(-8).toUpperCase()}
            </p>
          </div>

          <div className="rounded-2xl border border-white/8 bg-zinc-900/60 p-4 text-left space-y-2 text-sm">
            <div className="flex justify-between text-zinc-400">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatINR(createdOrder.subtotalPaise)}</span>
            </div>
            {createdOrder.discountPaise > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Coupon ({createdOrder.couponCode})</span>
                <span className="font-mono tabular-nums">-{formatINR(createdOrder.discountPaise)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-zinc-50 border-t border-white/8 pt-2">
              <span>Total</span>
              <span className="font-mono text-lg tabular-nums">{formatINR(createdOrder.totalPaise)}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {!isPaid && (
              <Button variant="emerald" size="lg" loading={paying} onClick={handlePayNow} className="flex-1">
                <CreditCard className="h-4 w-4" /> Pay {formatINR(createdOrder.totalPaise)}
              </Button>
            )}
            <Link to="/orders" className={isPaid ? "flex-1" : ""}>
              <Button variant="secondary" size="lg" className="w-full">
                View My Orders
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!cart.items.length) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14">
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to checkout"
          description="Add some items to your cart before proceeding to checkout."
          actionLabel="Browse Catalog"
          actionTo="/products"
        />
      </div>
    );
  }

  const discountPaise = appliedCoupon?.discountPaise || 0;
  const finalPaise = Math.max(0, cart.subtotalPaise - discountPaise);
  const hasStockIssue = cart.items.some((i) => !i.inStock);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50 mb-6">
        Checkout
      </h1>

      <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="obsidian-card rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-zinc-100">Shipping Address</h2>
            <textarea
              rows={3}
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House/Flat No., Street, Landmark, City, State, PIN"
              className="w-full rounded-xl bg-[#0C0C0E] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-orange-500/70 resize-none"
            />
          </div>

          <div className="obsidian-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Ticket className="h-4 w-4 text-orange-400" />
              <h2 className="text-base font-bold text-zinc-100">Apply Coupon</h2>
            </div>

            {appliedCoupon ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
                <div>
                  <p className="font-mono text-sm font-bold text-emerald-400">
                    {appliedCoupon.code}
                  </p>
                  <p className="text-xs text-emerald-300/80">
                    Saving {formatINR(appliedCoupon.discountPaise)} on this order
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput("");
                  }}
                  className="text-zinc-400 hover:text-white"
                  aria-label="Remove coupon"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code"
                  className="flex-1 rounded-xl bg-[#0C0C0E] border border-white/10 px-3.5 py-2.5 font-mono text-sm uppercase text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-orange-500/70"
                />
                <Button
                  type="button"
                  variant="secondary"
                  loading={previewing}
                  disabled={!couponInput.trim()}
                  onClick={handleApplyCoupon}
                >
                  Apply
                </Button>
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-5 obsidian-card rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-bold text-zinc-100">Order Summary</h2>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {cart.items.map((item) => (
              <div key={item.productId} className="flex items-center gap-3 text-sm">
                <img src={item.imageUrl} alt={item.name} className="h-12 w-12 rounded-lg object-cover bg-zinc-900 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="truncate font-medium text-zinc-200">{item.name}</p>
                  <p className="font-mono text-xs text-zinc-500">Qty {item.qty}</p>
                </div>
                <span className="font-mono text-sm text-zinc-100 tabular-nums shrink-0">
                  {formatINR(item.lineTotalPaise)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-white/8 pt-3 space-y-2 text-sm">
            <div className="flex justify-between text-zinc-400">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatINR(cart.subtotalPaise)}</span>
            </div>
            {discountPaise > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount ({appliedCoupon.code})</span>
                <span className="font-mono tabular-nums">-{formatINR(discountPaise)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-zinc-50 pt-2 border-t border-white/8">
              <span>Total</span>
              <span className="font-mono text-xl tabular-nums">{formatINR(finalPaise)}</span>
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            loading={placing}
            disabled={hasStockIssue || placing}
            className="w-full"
          >
            Place Order • {formatINR(finalPaise)}
          </Button>
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Protected by Idempotency-Key duplicate prevention
          </p>
        </aside>
      </form>
    </div>
  );
}
