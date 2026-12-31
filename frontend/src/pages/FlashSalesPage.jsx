import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Zap, RefreshCw, Flame } from "lucide-react";
import toast from "react-hot-toast";
import { flashSaleApi } from "../api/flashSaleApi";
import { orderApi } from "../api/orderApi";
import { useAuth } from "../context/AuthContext";
import { useFlashStockStream } from "../hooks/useFlashStockStream";
import { getErrorMessage } from "../utils/errors";
import FlashSaleCard from "../components/flash/FlashSaleCard";
import FlashClaimModal from "../components/flash/FlashClaimModal";
import PaymentHoldModal from "../components/flash/PaymentHoldModal";
import LiveFeedPill from "../components/flash/LiveFeedPill";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import { Skeleton } from "../components/common/Skeleton";

export default function FlashSalesPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claimSale, setClaimSale] = useState(null);
  const [claiming, setClaiming] = useState(false);
  const [waitlistId, setWaitlistId] = useState(null);
  const [heldOrder, setHeldOrder] = useState(null);
  const [paying, setPaying] = useState(false);
  const [flashTones, setFlashTones] = useState({});
  const flashTimers = useRef({});

  const loadSales = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const data = await flashSaleApi.list();
      setSales(data.sales || []);
    } catch (err) {
      if (!silent) toast.error(getErrorMessage(err, "Failed to load flash drops"));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSales();
    const timers = flashTimers.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, [loadSales]);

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
        loadSales({ silent: true });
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
    [loadSales, pulseCard]
  );

  const { status: streamStatus } = useFlashStockStream(handleStockEvent);

  const requireAuth = () => {
    if (!isAuthenticated) {
      toast.error("Please log in to participate in Flash Drops");
      navigate("/login", { state: { from: "/flash-sales" } });
      return false;
    }
    return true;
  };

  const handleOpenClaim = (sale) => {
    if (!requireAuth()) return;
    setClaimSale(sale);
  };

  const handleClaimSubmit = async (sale, shippingAddress) => {
    setClaiming(true);
    try {
      const res = await flashSaleApi.buy(sale._id, shippingAddress);
      toast.success(res.message || "Unit reserved! Complete payment within 2 minutes.");
      setSales((prev) =>
        prev.map((s) => (s._id === sale._id ? { ...s, remainingStock: res.remainingStock } : s))
      );
      setClaimSale(null);
      setHeldOrder(res.order);
    } catch (err) {
      const msg = getErrorMessage(err, "Could not claim drop");
      toast.error(msg);
      if (err.response?.status === 409 && msg.toLowerCase().includes("sold out")) {
        setSales((prev) =>
          prev.map((s) => (s._id === sale._id ? { ...s, remainingStock: 0 } : s))
        );
        pulseCard(sale._id, "sold_out");
        setClaimSale(null);
      }
    } finally {
      setClaiming(false);
    }
  };

  const handleWaitlist = async (sale) => {
    if (!requireAuth()) return;
    setWaitlistId(sale._id);
    try {
      const res = await flashSaleApi.joinWaitlist(sale._id);
      toast.success(
        res.message || "You're on the waitlist! We'll email you if a 2-min hold frees up."
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not join waitlist"));
    } finally {
      setWaitlistId(null);
    }
  };

  const handlePayOrder = async (orderId) => {
    setPaying(true);
    try {
      const res = await orderApi.pay(orderId);
      setHeldOrder(res.order);
      toast.success("Payment successful! Your drop is secured.");
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, "Payment failed"));
      return false;
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-400">
              <Flame className="h-3.5 w-3.5" /> High-Concurrency Drop Arena
            </span>
            <LiveFeedPill status={streamStatus} />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-50">
            Flash Drops
          </h1>
          <p className="text-sm text-zinc-400 max-w-xl">
            Atomic 1-unit-per-user reservations backed by Redis. Winning a drop holds your
            unit for <span className="font-mono text-rose-400">02:00</span> to pay before it
            returns to the waitlist.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={() => loadSales()} loading={loading}>
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Stock
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-96 rounded-2xl" />
          ))}
        </div>
      ) : sales.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="No active flash drops"
          description="Check back soon or browse regular products in our catalog."
          actionLabel="Explore Catalog"
          actionTo="/products"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {sales.map((sale) => (
            <FlashSaleCard
              key={sale._id}
              sale={sale}
              onClaim={handleOpenClaim}
              onWaitlist={handleWaitlist}
              waitlistLoading={waitlistId === sale._id}
              flashTone={flashTones[sale._id] || null}
            />
          ))}
        </div>
      )}

      <FlashClaimModal
        sale={claimSale}
        open={Boolean(claimSale)}
        onClose={() => !claiming && setClaimSale(null)}
        onSubmit={handleClaimSubmit}
        loading={claiming}
      />

      <PaymentHoldModal
        order={heldOrder}
        open={Boolean(heldOrder)}
        onClose={() => {
          setHeldOrder(null);
          loadSales({ silent: true });
        }}
        onPay={handlePayOrder}
        paying={paying}
      />
    </div>
  );
}
