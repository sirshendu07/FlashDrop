import { useState } from "react";
import { Ticket, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { couponApi } from "../../api/couponApi";
import { formatINR, rupeesToPaise } from "../../utils/currency";
import { formatDateTime, toLocalDateTimeInput } from "../../utils/time";
import { getErrorMessage } from "../../utils/errors";
import Input from "../common/Input";
import Button from "../common/Button";
import Badge from "../common/Badge";

export default function AdminCouponsTab({ coupons, onRefresh }) {
  const [form, setForm] = useState({
    code: "",
    discountPercent: "15",
    maxDiscountRupees: "500",
    minOrderRupees: "1000",
    maxUses: "50",
    expiresAt: toLocalDateTimeInput(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });
  const [creating, setCreating] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await couponApi.create({
        code: form.code.trim().toUpperCase(),
        discountPercent: Number(form.discountPercent),
        maxDiscountPaise: rupeesToPaise(form.maxDiscountRupees),
        minOrderPaise: rupeesToPaise(form.minOrderRupees || 0),
        maxUses: Number(form.maxUses),
        expiresAt: new Date(form.expiresAt).toISOString(),
      });
      toast.success("Coupon created");
      setForm((f) => ({ ...f, code: "" }));
      onRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to create coupon"));
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await couponApi.toggle(id);
      toast.success("Coupon status updated");
      onRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not toggle coupon"));
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="obsidian-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Ticket className="h-4 w-4 text-orange-400" />
          <h2 className="text-base font-bold text-zinc-50">Create Coupon</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <Input label="Code" required placeholder="SAVE15" value={form.code} onChange={set("code")} className="font-mono uppercase" />
          <Input label="Discount %" type="number" min="1" max="90" required value={form.discountPercent} onChange={set("discountPercent")} className="font-mono tabular-nums" />
          <Input label="Max Discount (₹)" type="number" min="1" required value={form.maxDiscountRupees} onChange={set("maxDiscountRupees")} className="font-mono tabular-nums" />
          <Input label="Min Order (₹)" type="number" min="0" value={form.minOrderRupees} onChange={set("minOrderRupees")} className="font-mono tabular-nums" />
          <Input label="Max Uses" type="number" min="1" required value={form.maxUses} onChange={set("maxUses")} className="font-mono tabular-nums" />
          <Input label="Expires At" type="datetime-local" required value={form.expiresAt} onChange={set("expiresAt")} />
        </div>

        <Button type="submit" size="sm" loading={creating}>
          <Plus className="h-4 w-4" /> Create Coupon
        </Button>
      </form>

      <div className="space-y-3">
        <h3 className="text-sm font-bold text-zinc-200">My Coupons ({coupons.length})</h3>
        {coupons.map((c) => (
          <div key={c._id} className="obsidian-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-base font-bold text-orange-400 tracking-wide">
                  {c.code}
                </span>
                <Badge tone={c.isActive ? "emerald" : "neutral"}>
                  {c.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <p className="text-xs text-zinc-400 font-mono tabular-nums">
                {c.discountPercent}% off • Cap {formatINR(c.maxDiscountPaise)} • Min {formatINR(c.minOrderPaise)} • Used {c.usedCount}/{c.maxUses}
              </p>
              <p className="text-[11px] text-zinc-500">Expires {formatDateTime(c.expiresAt)}</p>
            </div>
            <button
              type="button"
              onClick={() => handleToggle(c._id)}
              className={`relative h-6 w-11 rounded-full transition-colors ${
                c.isActive ? "bg-emerald-500" : "bg-zinc-700"
              }`}
              aria-label={`Toggle ${c.code}`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  c.isActive ? "left-[22px]" : "left-0.5"
                }`}
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
