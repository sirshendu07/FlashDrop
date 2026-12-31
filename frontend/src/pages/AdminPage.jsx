import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, Package, Ticket, Zap, Flame, Activity } from "lucide-react";
import toast from "react-hot-toast";
import { productApi } from "../api/productApi";
import { couponApi } from "../api/couponApi";
import { getErrorMessage } from "../utils/errors";
import AdminProductsTab from "../components/admin/AdminProductsTab";
import AdminCouponsTab from "../components/admin/AdminCouponsTab";
import AdminFlashSalesTab from "../components/admin/AdminFlashSalesTab";
import AdminConcurrencyLabTab from "../components/admin/AdminConcurrencyLabTab";
import AdminMetricsTab from "../components/admin/AdminMetricsTab";
import { Skeleton } from "../components/common/Skeleton";

const TABS = [
  { id: "products", label: "My Products", icon: Package },
  { id: "coupons", label: "My Coupons", icon: Ticket },
  { id: "flash", label: "Launch Flash Sale", icon: Zap },
  { id: "lab", label: "Concurrency Lab", icon: Flame },
  { id: "metrics", label: "System Metrics", icon: Activity },
];

export default function AdminPage() {
  const [tab, setTab] = useState("products");
  const [products, setProducts] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [pRes, cRes] = await Promise.all([productApi.getMine(), couponApi.getMine()]);
      setProducts(pRes.products || []);
      setCoupons(cRes.coupons || []);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load studio data"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/15 border border-orange-500/30 text-orange-400">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-50">
              Seller Studio
            </h1>
            <p className="text-xs text-zinc-400">
              Manage your inventory, coupons, flash drops, stress tests, and live telemetry.
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar border-b border-white/8 pb-3">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              tab === id
                ? "bg-orange-500 text-zinc-950"
                : "bg-zinc-900/80 text-zinc-400 hover:text-white border border-white/8"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {loading && (tab === "products" || tab === "coupons" || tab === "flash") ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : (
        <>
          {tab === "products" && (
            <AdminProductsTab products={products} onRefresh={loadData} />
          )}
          {tab === "coupons" && (
            <AdminCouponsTab coupons={coupons} onRefresh={loadData} />
          )}
          {tab === "flash" && (
            <AdminFlashSalesTab products={products} onLaunched={loadData} />
          )}
          {tab === "lab" && <AdminConcurrencyLabTab />}
          {tab === "metrics" && <AdminMetricsTab />}
        </>
      )}
    </div>
  );
}
