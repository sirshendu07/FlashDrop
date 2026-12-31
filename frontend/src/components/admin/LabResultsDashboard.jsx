import { useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, Clock } from "lucide-react";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "winners", label: "Winners" },
  { id: "soldout", label: "Sold Out" },
];

export default function LabResultsDashboard({ report }) {
  const [filter, setFilter] = useState("all");
  const { summary, latency, outcomes = [] } = report;

  const filtered = useMemo(() => {
    if (filter === "winners") return outcomes.filter((o) => o.status === 201);
    if (filter === "soldout") return outcomes.filter((o) => o.status === 409);
    return outcomes;
  }, [filter, outcomes]);

  const kpis = [
    { label: "Winners (HTTP 201)", value: summary.winners, tone: "text-emerald-400" },
    { label: "Rejected Sold Out (409)", value: summary.soldOut, tone: "text-rose-400" },
    { label: "MongoDB Orders Created", value: summary.dbOrdersCount, tone: "text-zinc-50" },
    { label: "Remaining Redis Stock", value: summary.redisRemainingStock, tone: "text-orange-400" },
    {
      label: "Oversold Units",
      value: summary.oversold,
      tone: summary.oversold === 0 ? "text-emerald-400" : "text-rose-400",
    },
  ];

  const latItems = [
    { label: "Total Wall", value: `${latency.totalWallMs}ms` },
    { label: "Avg", value: `${latency.avgMs}ms` },
    { label: "P50", value: `${latency.p50Ms}ms` },
    { label: "P95", value: `${latency.p95Ms}ms` },
    { label: "Max", value: `${latency.maxMs}ms` },
  ];

  return (
    <div className="space-y-5">
      {/* Reconciliation Banner */}
      <div
        className={`flex items-center gap-3 rounded-2xl border p-4 ${
          summary.reconciled
            ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
            : "border-rose-500/35 bg-rose-500/10 text-rose-300"
        }`}
      >
        {summary.reconciled ? (
          <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
        ) : (
          <AlertTriangle className="h-6 w-6 shrink-0 text-rose-400" />
        )}
        <div className="min-w-0">
          <p className="text-sm sm:text-base font-bold">
            {summary.reconciled
              ? "ZERO OVERSELLING — Redis & MongoDB 100% Reconciled"
              : "Reconciliation Mismatch Detected — Inspect Outcomes Below"}
          </p>
          <p className="text-xs opacity-80 font-mono tabular-nums mt-0.5">
            Redis Buyers Set: {summary.redisBuyersCount} • DB Orders: {summary.dbOrdersCount} • Errors: {summary.errors}
          </p>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpis.map((k) => (
          <div key={k.label} className="obsidian-card rounded-2xl p-4 space-y-1">
            <p className="text-[11px] font-medium text-zinc-400 leading-snug">{k.label}</p>
            <p className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums ${k.tone}`}>
              {k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Latency Strip */}
      <div className="obsidian-card rounded-2xl p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-400 mb-3">
          <Clock className="h-3.5 w-3.5 text-orange-400" /> Latency Breakdown
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {latItems.map((item) => (
            <div key={item.label} className="rounded-xl bg-zinc-950/70 border border-white/8 px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">{item.label}</p>
              <p className="font-mono text-sm font-bold text-zinc-100 tabular-nums mt-0.5">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Buyer Outcome Feed */}
      <div className="obsidian-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-zinc-100">
            Buyer Outcome Feed ({filtered.length})
          </h3>
          <div className="flex gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  filter === f.id
                    ? "bg-orange-500 text-zinc-950"
                    : "bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-white/6 pr-1">
          {filtered.map((o, idx) => {
            const isWin = o.status === 201;
            return (
              <div
                key={`${o.buyer}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs font-mono tabular-nums"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-zinc-200 font-semibold shrink-0">{o.buyer}</span>
                  <span className="text-zinc-600">→</span>
                  <span
                    className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                      isWin
                        ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
                        : "border-rose-500/30 bg-rose-500/15 text-rose-400"
                    }`}
                  >
                    HTTP {o.status}
                  </span>
                  <span className="text-zinc-400 font-sans truncate">{o.message}</span>
                </div>
                <span className="text-zinc-300 shrink-0">{o.latencyMs}ms</span>
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-[11px] text-zinc-500 text-center italic">
        Runs against isolated temporary records and auto-cleans Atlas &amp; Redis after verification.
      </p>
    </div>
  );
}
