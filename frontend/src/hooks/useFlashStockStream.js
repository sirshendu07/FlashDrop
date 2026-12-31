import { useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "../api/client";

export function useFlashStockStream(onStockEvent) {
  const [status, setStatus] = useState("connecting");
  const handlerRef = useRef(onStockEvent);

  useEffect(() => {
    handlerRef.current = onStockEvent;
  }, [onStockEvent]);

  useEffect(() => {
    if (typeof EventSource === "undefined") {
      setStatus("reconnecting");
      return undefined;
    }

    const url = `${API_BASE_URL}/api/flash-sales/stream`;
    const eventSource = new EventSource(url);

    const markConnected = () => setStatus("connected");

    eventSource.onopen = markConnected;
    eventSource.addEventListener("connected", markConnected);

    eventSource.addEventListener("stock", (e) => {
      try {
        const payload = JSON.parse(e.data);
        handlerRef.current?.(payload);
      } catch {
        // ignore malformed frames
      }
    });

    eventSource.onerror = () => {
      setStatus("reconnecting");
    };

    return () => {
      eventSource.close();
    };
  }, []);

  return { status, isConnected: status === "connected" };
}
