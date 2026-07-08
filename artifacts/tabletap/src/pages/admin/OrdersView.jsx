import { useEffect, useState } from "react";
import { api } from "../../lib/api";

export function OrdersView() {
  const [orders, setOrders] = useState([]);
  useEffect(() => {
    const load = () => api.get("/orders").then((r) => setOrders(r.data));
    load();
    const iv = setInterval(load, 5000);
    return () => clearInterval(iv);
  }, []);
  return (
    <>
      <div className="mb-6">
        <span className="text-xs font-bold uppercase tracking-widest text-[#9CA3AF]">Orders</span>
        <h1 className="text-4xl font-black text-[#264653] mt-1" style={{ fontFamily: "Outfit" }}>All Orders</h1>
      </div>
      <div className="bg-white rounded-2xl border border-gray-100 soft-shadow overflow-hidden">
        <div className="grid grid-cols-6 gap-4 p-4 border-b border-gray-100 text-xs font-bold uppercase tracking-widest text-[#9CA3AF]">
          <div>Table</div><div>Items</div><div>Phone</div><div>Payment</div><div>Total</div><div>Status</div>
        </div>
        {orders.length === 0 ? (
          <div className="p-8 text-center text-[#9CA3AF] text-sm">No orders yet.</div>
        ) : orders.map((o) => (
          <div key={o.id} className="grid grid-cols-6 gap-4 p-4 border-b border-gray-50 items-center text-sm">
            <div className="font-black text-[#264653]">{o.table_number}</div>
            <div className="text-[#4B5563]">{o.items.length}</div>
            <div className="text-[#4B5563] truncate">{o.customer_phone}</div>
            <div className="uppercase text-xs font-bold text-[#4B5563]">{o.payment_method}</div>
            <div className="font-black text-[#264653]">₹{o.total}</div>
            <div>
              <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded ${o.status === "completed" ? "bg-[#10B981]/10 text-[#065F46]" : o.status === "cancelled" ? "bg-red-50 text-red-500" : "bg-[#E76F51]/10 text-[#E76F51]"}`}>{o.status}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
