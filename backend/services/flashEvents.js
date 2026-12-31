import redis from "../config/redis.js";

const CHANNEL = "flash:stock:updates";
const clients = new Set();

let subscriber = null;
let subInitPromise = null;

const ensureSubscriber = async () => {
  if (subscriber && subscriber.status === "ready") return;
  if (subInitPromise) return subInitPromise;

  subInitPromise = (async () => {
    subscriber = redis.duplicate();
    subscriber.on("error", (err) => {
      console.error("Redis SSE subscriber error:", err.message);
    });
    subscriber.on("message", (channel, message) => {
      if (channel !== CHANNEL) return;
      const frame = `event: stock\ndata: ${message}\n\n`;
      for (const res of clients) {
        try {
          res.write(frame);
        } catch {
          clients.delete(res);
        }
      }
    });

    if (subscriber.status === "wait") {
      await subscriber.connect();
    }
    await subscriber.subscribe(CHANNEL);
  })().catch((err) => {
    subInitPromise = null;
    throw err;
  });

  return subInitPromise;
};

export const publishStockUpdate = async ({ saleId, remainingStock, reason }) => {
  try {
    const payload = JSON.stringify({
      saleId: String(saleId),
      remainingStock: Math.max(0, Number(remainingStock) || 0),
      reason,
      timestamp: Date.now(),
    });
    await redis.publish(CHANNEL, payload);
  } catch (err) {
    console.error("Failed to publish stock update:", err.message);
  }
};

export const registerSseClient = async (req, res) => {
  await ensureSubscriber();

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
  clients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(": ping\n\n");
    } catch {
      clearInterval(heartbeat);
      clients.delete(res);
    }
  }, 25000);

  req.on("close", () => {
    clearInterval(heartbeat);
    clients.delete(res);
  });
};

export const getSseClientCount = () => clients.size;