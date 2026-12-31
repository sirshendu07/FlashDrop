import { CheckCircle2, Clock, AlertTriangle, CreditCard } from "lucide-react";
import { Link } from "react-router-dom";
import Modal from "../common/Modal";
import Button from "../common/Button";
import { useCountdown } from "../../hooks/useCountdown";
import { formatINR } from "../../utils/currency";

export default function PaymentHoldModal({ order, open, onClose, onPay, paying }) {
  const { formatted, expired } = useCountdown(order?.expiresAt, { includeHours: false });

  if (!order) return null;
  const isPaid = order.status === "PAID";
  const isExpired = !isPaid && (expired || order.status === "CANCELLED");

  const handlePay = () => {
    onPay(order._id);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isPaid ? "Payment Confirmed!" : isExpired ? "Hold Expired" : "Unit Reserved!"}
      subtitle={
        isPaid
          ? "Your Flash Drop order is locked in."
          : isExpired
            ? "The 2-minute payment window elapsed and the unit returned to stock."
            : "Complete payment before the timer hits 00:00."
      }
    >
      <div className="space-y-5">
        {isPaid ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-2">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <p className="font-mono text-xl font-bold text-zinc-50 tabular-nums">
              {formatINR(order.totalPaise)}
            </p>
            <p className="text-xs text-emerald-300">Order #{order._id.slice(-8).toUpperCase()}</p>
          </div>
        ) : isExpired ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center space-y-2">
            <AlertTriangle className="mx-auto h-10 w-10 text-rose-400" />
            <p className="text-sm font-semibold text-rose-300">Reservation Released</p>
            <p className="text-xs text-zinc-400">
              You can join the restock waitlist if another drop unit frees up.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300">
              <Clock className="h-3.5 w-3.5" /> Payment Window Remaining
            </div>
            <p className="font-mono text-4xl font-bold text-rose-400 tabular-nums">
              {formatted}
            </p>
            <p className="text-xs text-zinc-400 pt-1">
              Total due:{" "}
              <span className="font-mono font-bold text-zinc-100 tabular-nums">
                {formatINR(order.totalPaise)}
              </span>
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          {!isPaid && !isExpired && (
            <Button variant="emerald" size="lg" loading={paying} onClick={handlePay} className="flex-1">
              <CreditCard className="h-4 w-4" /> Pay {formatINR(order.totalPaise)} Now
            </Button>
          )}
          <Link to="/orders" onClick={onClose} className={isPaid || isExpired ? "flex-1" : ""}>
            <Button variant="secondary" size="lg" className="w-full">
              View Orders
            </Button>
          </Link>
        </div>
      </div>
    </Modal>
  );
}
