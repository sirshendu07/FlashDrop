import { useState } from "react";
import { Flame, Zap } from "lucide-react";
import toast from "react-hot-toast";
import { adminApi } from "../../api/adminApi";
import { getErrorMessage } from "../../utils/errors";
import Button from "../common/Button";
import LabResultsDashboard from "./LabResultsDashboard";

const PRESETS = [
  { label: "10 vs 1", buyers: 10, stock: 1 },
  { label: "50 vs 3", buyers: 50, stock: 3 },
  { label: "100 vs 5", buyers: 100, stock: 5 },
];

export default function AdminConcurrencyLabTab() {
  const [buyers, setBuyers] = useState(50);
  const [stock, setStock] = useState(3);
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState(null);

  const clampBuyers = (v) => Math.min(100, Math.max(5, Math.floor(Number(v) || 5)));
  const clampStock = (v) => Math.min(20, Math.max(1, Math.floor(Number(v) || 1)));

  const handleRun = async () => {
    setRunning(true);
    try {
      const data = await adminApi.runFlashLab({ buyers, stock });
      setReport(data);
      if (data.summary?.reconciled) {
        toast.success("Burst verified — 0 oversold units!");
      } else {
        toast.error("Burst completed with mismatch — review dashboard.");
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Concurrency test failed"));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-zinc-50 flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-400" /> Concurrency Stress Lab
            </h2>
            <p className="text-xs text-zinc-400 max-w-xl">
              Fire simultaneous purchase requests against an isolated Redis + MongoDB flash sale
              to prove atomic zero-oversell locking in real time.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setBuyers(p.buyers);
                  setStock(p.stock);
                }}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  buyers === p.buyers && stock === p.stock
                    ? "border-orange-500 bg-orange-500/15 text-orange-300"
                    : "border-white/10 bg-zinc-900 text-zinc-300 hover:border-white/25"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <label className="text-xs font-semibold text-zinc-300">
                Simultaneous Buyers (5–100)
              </label>
              <input
                type="number"
                min={5}
                max={100}
                value={buyers}
                onChange={(e) => setBuyers(clampBuyers(e.target.value))}
                className="w-20 rounded-lg bg-[#0C0C0E] border border-white/10 px-2.5 py-1 text-center font-mono text-sm font-bold text-orange-400 tabular-nums outline-none focus:border-orange-500"
              />
            </div>
            <input
              type="range"
              min={5}
              max={100}
              value={buyers}
              onChange={(e) => setBuyers(Number(e.target.value))}
              className="w-full accent-orange-500"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <label className="text-xs font-semibold text-zinc-300">
                Available Stock (1–20)
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={stock}
                onChange={(e) => setStock(clampStock(e.target.value))}
                className="w-20 rounded-lg bg-[#0C0C0E] border border-white/10 px-2.5 py-1 text-center font-mono text-sm font-bold text-orange-400 tabular-nums outline-none focus:border-orange-500"
              />
            </div>
            <input
              type="range"
              min={1}
              max={20}
              value={stock}
              onChange={(e) => setStock(Number(e.target.value))}
              className="w-full accent-orange-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-zinc-500 font-mono tabular-nums">
            Scenario: {buyers} concurrent buyers racing for {stock} unit{stock > 1 ? "s" : ""}
          </p>
          <Button size="lg" loading={running} onClick={handleRun}>
            <Zap className="h-4 w-4 fill-current" /> Run Concurrency Burst
          </Button>
        </div>
      </div>

      {report && <LabResultsDashboard report={report} />}
    </div>
  );
}
