import asyncHandler from "../utils/asyncHandler.js";
import { runFlashConcurrencyLab } from "../services/labService.js";
import { getSystemMetrics, resetCacheMetrics } from "../services/metricsService.js";

export const triggerFlashLab = asyncHandler(async (req, res) => {
  const { buyers, stock } = req.body || {};
  const report = await runFlashConcurrencyLab({
    adminId: req.user.id,
    buyers,
    stock,
  });
  res.json(report);
});

export const fetchSystemMetrics = asyncHandler(async (req, res) => {
  const metrics = await getSystemMetrics();
  res.json(metrics);
});

export const clearCacheMetrics = asyncHandler(async (req, res) => {
  await resetCacheMetrics();
  res.json({ message: "Cache hit/miss counters reset" });
});