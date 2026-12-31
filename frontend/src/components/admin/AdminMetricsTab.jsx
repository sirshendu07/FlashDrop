import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Database,
  RefreshCw,
  RotateCcw,
  Radio,
  Clock,
  Key,
  Layers,
} from "lucide-react";
import toast from "react-hot-toast";
import { adminApi } from "../../api/adminApi";
import { formatUptime } from "../../utils/time";
import { getErrorMessage } from "../../utils/errors";
import Button from "../common/Button";
import { Skeleton } from "../common/Skeleton";

export default function AdminMetricsTab() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const loadMetrics = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setRefreshing(true);
    try {
      const data = await adminApi.getMetrics();
      setMetrics(data);
    } catch (err) {
      if (!silent) toast.error(getErrorMessage(err, "Failed to load metrics"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMetrics({ silent: true });
  }, [loadMetrics]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const id = setInterval(() => loadMetrics({ silent: true }), 10000);
    return () => clearInterval(id);
  }, [autoRefresh, loadMetrics]);

  const handleResetCache = async () => {
    setResetting(true);
    try {
      const res = await adminApi.resetCacheMetrics();
      toast.success(res.message || "Cache counters reset");
      loadMetrics({ silent: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not reset counters"));
    } finally {
      setResetting(false);
    }
  };

  if (loading && !metrics) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
    );
  }

  const cache = metrics?.cache || { hits: 0, misses: 0, totalLookups: 0, hitRatePercent: 0 };
  const redis = metrics?.redis || {};
  const store = metrics?.store || {};
  const hitPct = cache.hitRatePercent || 0;
  const missPct = cache.totalLookups > 0 ? Math.max(0, 100 - hitPct) : 0;

  const storeStats = [
    { label: "Active Products", value: store.activeProducts ?? 0 },
    { label: "Live Flash Drops", value: store.liveFlashSales ?? 0, tone: "text-orange-400" },
    { label: "Total Orders", value: store.totalOrders ?? 0 },
    { label: "Paid Orders", value: store.paidOrders ?? 0, tone: "text-emerald-400" },
    { label: "Pending Orders", value: store.pendingOrders ?? 0, tone: "text-amber-400" },
    { label: "Server Uptime", value: formatUptime(metrics?.uptimeSec ?? 0) },
  ];

  return (
    <div className="space-y-6">
      {/* Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-50 flex items-center gap-2">
            <Activity className="h-5 w-5 text-emerald-400" /> System &amp; Cache Telemetry
          </h2>
          <p className="text-xs text-zinc-400">
            Live Redis memory, cache-aside efficiency, active holds, and SSE streams.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              autoRefresh
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : "border-white/10 bg-zinc-900 text-zinc-400"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                autoRefresh ? "bg-emerald-400 animate-pulse" : "bg-zinc-600"
              }`}
            />
            Auto-Refresh {autoRefresh ? "ON" : "OFF"}
          </button>
          <Button
            variant="secondary"
            size="sm"
            loading={refreshing}
            onClick={() => loadMetrics()}
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button
            variant="danger"
            size="sm"
            loading={resetting}
            onClick={handleResetCache}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Cache Counters
          </Button>
        </div>
      </div>

      {/* Main Two Cards */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Cache-Aside Performance */}
        <div className="obsidian-card rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Redis Cache-Aside Performance
              </p>
              <p className="font-mono text-4xl sm:text-5xl font-extrabold text-emerald-400 tabular-nums mt-1">
                {hitPct.toFixed(1)}%
              </p>
              <p className="text-xs text-zinc-500 mt-0.5">Hit rate across product reads</p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <p className="text-[11px] text-zinc-500 uppercase">Total Lookups</p>
              <p className="text-xl font-bold text-zinc-100">{cache.totalLookups}</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-800 flex">
              <div
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${hitPct}%` }}
              />
              <div
                className="h-full bg-amber-500 transition-all duration-500"
                style={{ width: `${missPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="text-emerald-400">Hits: {cache.hits}</span>
              <span className="text-amber-400">Misses: {cache.misses}</span>
            </div>
          </div>
        </div>

        {/* Redis Runtime & Concurrency */}
        <div className="obsidian-card rounded-2xl p-6 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
            <Database className="h-4 w-4 text-orange-400" /> Redis Runtime &amp; Concurrency
          </p>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="rounded-xl bg-zinc-950/70 border border-white/8 p-3.5 space-y-1">
              <p className="text-[11px] text-zinc-500 flex items-center gap-1">
                <Layers className="h-3 w-3" /> Used Memory
              </p>
              <p className="font-mono text-sm sm:text-base font-bold text-zinc-100 tabular-nums">
                {redis.usedMemoryHuman || "N/A"} / {redis.maxMemoryHuman || "N/A"}
              </p>
              <p className="font-mono text-[10px] text-zinc-500 tabular-nums">
                Peak: {redis.peakMemoryHuman || "N/A"}
              </p>
            </div>

            <div className="rounded-xl bg-zinc-950/70 border border-white/8 p-3.5 space-y-1">
              <p className="text-[11px] text-zinc-500 flex items-center gap-1">
                <Key className="h-3 w-3" /> Total Keys in Redis
              </p>
              <p className="font-mono text-2xl font-bold text-zinc-100 tabular-nums">
                {redis.totalKeys ?? 0}
              </p>
            </div>

            <div className="rounded-xl bg-zinc-950/70 border border-white/8 p-3.5 space-y-1">
              <p className="text-[11px] text-zinc-500 flex items-center gap-1">
                <Clock className="h-3 w-3 text-rose-400" /> Active Payment Holds
              </p>
              <p className="font-mono text-2xl font-bold text-orange-400 tabular-nums">
                {redis.activeOrderHolds ?? 0}
              </p>
              <p className="text-[10px] text-zinc-500 font-mono">flash:holds ZSET</p>
            </div>

            <div className="rounded-xl bg-zinc-950/70 border border-white/8 p-3.5 space-y-1">
              <p className="text-[11px] text-zinc-500 flex items-center gap-1">
                <Radio className="h-3 w-3 text-emerald-400" /> Live SSE Viewers
              </p>
              <p className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                {redis.liveSseClients ?? 0}
              </p>
              <p className="text-[10px] text-zinc-500">open browser streams</p>
            </div>
          </div>
        </div>
      </div>

      {/* Store Snapshot Cards */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Store Snapshot
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {storeStats.map((stat) => (
            <div key={stat.label} className="obsidian-card rounded-2xl p-4 space-y-1">
              <p className="text-[11px] text-zinc-500">{stat.label}</p>
              <p
                className={`font-mono text-xl font-bold tabular-nums ${
                  stat.tone || "text-zinc-100"
                }`}
              >
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
