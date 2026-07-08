import { useEffect, useState } from "react";
import { api } from "../lib/api";

export function useActiveOrders(pollMs = 4000) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    const load = () => api.get("/orders/active")
      .then((r) => alive && setOrders(r.data))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    load();
    const iv = setInterval(load, pollMs);
    return () => { alive = false; clearInterval(iv); };
  }, [pollMs]);

  const advance = async (order, nextStatus) => {
    await api.patch(`/orders/${order.id}/status`, { status: nextStatus });
    setOrders((os) => os.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
      .filter((o) => o.status !== "completed"));
  };

  return { orders, loading, advance };
}
