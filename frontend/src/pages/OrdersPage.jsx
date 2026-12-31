import { useCallback, useEffect, useState } from "react";
import { Package, CreditCard, Zap } from "lucide-react";
import toast from "react-hot-toast";
import { orderApi } from "../api/orderApi";
import { formatINR } from "../utils/currency";
import { formatDateTime } from "../utils/time";
import { ORDER_STATUS_STYLES } from "../utils/constants";
import { getErrorMessage } from "../utils/errors";
import { useCountdown } from "../hooks/useCountdown";
import Button from "../components/common/Button";
import Badge from "../components/common/Badge";
import EmptyState from "../components/common/EmptyState";
import { OrderCardSkeleton } from "../components/common/Skeleton";

function OrderCard({ order, onPay, payingId }) {
  const { formatted, expired } = useCountdown(order.expiresAt, { includeHours: false });
  const canPay =
    order.status === "PENDING" && (!order.expiresAt || !expired);

  return (
    <div className="obsidian-card rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-bold text-zinc-100">
            #{order._id.slice(-8).toUpperCase()}
          </span>
          {order.type === "FLASH" && (
            <Badge tone="orange">
              <Zap className="h-3 w-3 fill-current" /> FLASH DROP
            </Badge>
          )}
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
              ORDER_STATUS_STYLES[order.status] || ""
            }`}
          >
            {order.status}
          </span>
        </div>
        <span className="text-xs text-zinc-500">{formatDateTime(order.createdAt)}</span>
      </div>

      <div className="space-y-2 border-y border-white/8 py-3">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between gap-3 text-sm">
            <span className="text-zinc-300 truncate">
              {item.name} <span className="font-mono text-xs text-zinc-500">× {item.qty}</span>
            </span>
            <span className="font-mono text-zinc-100 tabular-nums shrink-0">
              {formatINR(item.lineTotalPaise)}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-zinc-400 space-y-0.5">
          {order.discountPaise > 0 && (
            <p className="text-emerald-400 font-mono tabular-nums">
              Coupon {order.couponCode}: -{formatINR(order.discountPaise)}
            </p>
          )}
          <p className="truncate max-w-xs">Ship to: {order.shippingAddress}</p>
        </div>

        <div className="flex items-center gap-3 ml-auto">
          {order.status === "PENDING" && order.expiresAt && !expired && (
            <span className="font-mono text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-2.5 py-1 tabular-nums">
              {formatted} left
            </span>
          )}
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Total</p>
            <p className="font-mono text-lg font-bold text-zinc-50 tabular-nums">
              {formatINR(order.totalPaise)}
            </p>
          </div>
          {canPay && (
            <Button
              variant="emerald"
              size="sm"
              loading={payingId === order._id}
              onClick={() => onPay(order._id)}
            >
              <CreditCard className="h-3.5 w-3.5" /> Pay Now
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await orderApi.list();
      setOrders(res.orders || []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load orders"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handlePay = async (id) => {
    setPayingId(id);
    try {
      const res = await orderApi.pay(id);
      setOrders((prev) => prev.map((o) => (o._id === id ? res.order : o)));
      toast.success("Payment successful!");
    } catch (err) {
      toast.error(getErrorMessage(err, "Payment failed"));
      loadOrders();
    } finally {
      setPayingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50">
          Orders &amp; Payments
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Track regular purchases and active 2-minute Flash Drop holds.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <OrderCardSkeleton key={i} />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          description="Once you place an order or claim a Flash Drop, it will appear here."
          actionLabel="Start Shopping"
          actionTo="/products"
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderCard key={order._id} order={order} onPay={handlePay} payingId={payingId} />
          ))}
        </div>
      )}
    </div>
  );
}
