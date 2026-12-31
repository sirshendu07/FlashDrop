import { useState } from "react";
import { Zap } from "lucide-react";
import toast from "react-hot-toast";
import { flashSaleApi } from "../../api/flashSaleApi";
import { formatINR, rupeesToPaise } from "../../utils/currency";
import { toLocalDateTimeInput } from "../../utils/time";
import { getErrorMessage } from "../../utils/errors";
import Input from "../common/Input";
import Button from "../common/Button";

export default function AdminFlashSalesTab({ products, onLaunched }) {
  const eligible = products.filter((p) => p.isActive && p.stock > 0);
  const [productId, setProductId] = useState(eligible[0]?._id || "");
  const [flashPriceRupees, setFlashPriceRupees] = useState("");
  const [totalStock, setTotalStock] = useState("1");
  const [startsAt, setStartsAt] = useState(() => toLocalDateTimeInput(Date.now()));
  const [endsAt, setEndsAt] = useState(() =>
    toLocalDateTimeInput(Date.now() + 10 * 60 * 1000)
  );
  const [submitting, setSubmitting] = useState(false);

  const selected = products.find((p) => p._id === productId) || eligible[0];

  const applyPreset = (delayMin, durationMin) => {
    const start = Date.now() + delayMin * 60 * 1000;
    const end = start + durationMin * 60 * 1000;
    setStartsAt(toLocalDateTimeInput(start));
    setEndsAt(toLocalDateTimeInput(end));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected) return toast.error("Select an in-stock product first");
    const flashPricePaise = rupeesToPaise(flashPriceRupees);
    const qty = Number(totalStock);

    if (!Number.isInteger(flashPricePaise) || flashPricePaise < 100) {
      return toast.error("Flash price must be at least ₹1");
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > selected.stock) {
      return toast.error(`Quantity must be between 1 and ${selected.stock}`);
    }

    setSubmitting(true);
    try {
      await flashSaleApi.create({
        productId: selected._id,
        flashPricePaise,
        totalStock: qty,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
      });
      toast.success("Flash Drop launched! Stock moved to Redis.");
      setFlashPriceRupees("");
      setTotalStock("1");
      onLaunched();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not launch flash sale"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5 max-w-2xl">
      <div className="flex items-center gap-2">
        <Zap className="h-5 w-5 text-orange-400 fill-current" />
        <div>
          <h2 className="text-base font-bold text-zinc-50">Launch Flash Sale</h2>
          <p className="text-xs text-zinc-400">
            Atomically deducts units from your product stock into Redis for zero-oversell drops.
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-medium text-zinc-300">Owned Product</label>
        <select
          value={selected?._id || ""}
          onChange={(e) => setProductId(e.target.value)}
          required
          className="w-full rounded-xl bg-[#0C0C0E] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-orange-500/70"
        >
          {eligible.length === 0 ? (
            <option value="">No active in-stock products available</option>
          ) : (
            eligible.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} — {formatINR(p.pricePaise)} ({p.stock} in stock)
              </option>
            ))
          )}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Input
          label="Flash Price (₹)"
          type="number"
          step="0.01"
          min="1"
          required
          placeholder="e.g. 999"
          value={flashPriceRupees}
          onChange={(e) => setFlashPriceRupees(e.target.value)}
          className="font-mono tabular-nums"
        />
        <Input
          label={`Drop Quantity${selected ? ` (max ${selected.stock})` : ""}`}
          type="number"
          min="1"
          max={selected?.stock || 1}
          required
          value={totalStock}
          onChange={(e) => setTotalStock(e.target.value)}
          className="font-mono tabular-nums"
        />
      </div>

      <div className="space-y-2">
        <span className="block text-xs font-medium text-zinc-400">Quick Presets</span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyPreset(0, 10)}
            className="rounded-lg border border-orange-500/30 bg-orange-500/10 px-3 py-1.5 text-xs font-medium text-orange-300 hover:bg-orange-500/20"
          >
            Start Now for 10 mins
          </button>
          <button
            type="button"
            onClick={() => applyPreset(0, 60)}
            className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
          >
            Start Now for 1 hr
          </button>
          <button
            type="button"
            onClick={() => applyPreset(5, 30)}
            className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
          >
            In 5 mins (30m)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Input label="Starts At" type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        <Input label="Ends At" type="datetime-local" required value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
      </div>

      <Button type="submit" loading={submitting} disabled={eligible.length === 0} size="lg">
        <Zap className="h-4 w-4 fill-current" /> Launch Flash Drop
      </Button>
    </form>
  );
}
