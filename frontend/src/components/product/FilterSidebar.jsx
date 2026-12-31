import { RotateCcw } from "lucide-react";
import { CATEGORIES, CATEGORY_LABELS } from "../../utils/constants";
import Button from "../common/Button";

export default function FilterSidebar({ filters, onChange, onReset }) {
  const update = (patch) => onChange({ ...filters, ...patch, page: 1 });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-zinc-100 tracking-wide">Filters</h3>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-orange-400"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
          Category
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => update({ category: "" })}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors ${
              !filters.category
                ? "border-orange-500 bg-orange-500/15 text-orange-300"
                : "border-white/10 bg-zinc-900 text-zinc-400 hover:text-white"
            }`}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => update({ category: cat })}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors ${
                filters.category === cat
                  ? "border-orange-500 bg-orange-500/15 text-orange-300"
                  : "border-white/10 bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
          Brand
        </label>
        <input
          type="text"
          value={filters.brand}
          onChange={(e) => update({ brand: e.target.value })}
          placeholder="e.g. Sony, Apple, Nike"
          className="w-full rounded-xl bg-[#0C0C0E] border border-white/10 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-orange-500/60"
        />
      </div>

      <div className="space-y-2">
        <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
          Price Range (₹)
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={filters.minPrice}
            onChange={(e) => update({ minPrice: e.target.value })}
            placeholder="Min"
            className="w-full rounded-xl bg-[#0C0C0E] border border-white/10 px-3 py-2 font-mono text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-orange-500/60 tabular-nums"
          />
          <input
            type="number"
            min={0}
            value={filters.maxPrice}
            onChange={(e) => update({ maxPrice: e.target.value })}
            placeholder="Max"
            className="w-full rounded-xl bg-[#0C0C0E] border border-white/10 px-3 py-2 font-mono text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-orange-500/60 tabular-nums"
          />
        </div>
      </div>

      <label className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-900/70 px-3.5 py-2.5 cursor-pointer">
        <span className="text-sm font-medium text-zinc-200">On Offer Only</span>
        <input
          type="checkbox"
          checked={filters.onOffer}
          onChange={(e) => update({ onOffer: e.target.checked })}
          className="h-4 w-4 accent-orange-500 rounded"
        />
      </label>

      <Button variant="secondary" size="sm" onClick={onReset} className="w-full">
        Clear All Filters
      </Button>
    </div>
  );
}
