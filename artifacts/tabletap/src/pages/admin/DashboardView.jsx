import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { Loader2, IndianRupee, CircleDollarSign, ShoppingBag, TrendingUp } from "lucide-react";

function StatCard({ Icon, label, value, tint }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 soft-shadow">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold uppercase tracking-widest text-[#9CA3AF]">{label}</span>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${tint}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="text-3xl font-black text-[#264653]" style={{ fontFamily: "Outfit" }}>{value}</div>
    </div>
  );
}

function PaymentRow({ label, value, total, color }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-bold text-[#4B5563]">{label}</span>
        <span className="text-sm font-black text-[#264653]">₹{value.toFixed(0)}</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

export function DashboardView() {
  const [data, setData] = useState(null);
  useEffect(() => {
    const load = () => api.get("/analytics/daily").then((r) => setData(r.data)).catch(() => {});
    load();
    const iv = setInterval(load, 5000);
    return () => clearInterval(iv);
  }, []);
  if (!data) return <div className="py-10"><Loader2 className="w-6 h-6 animate-spin text-[#E76F51]" /></div>;
  return (
    <>
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-widest text-[#9CA3AF]">Today · {data.date}</span>
        <h1 className="text-4xl font-black text-[#264653] mt-1" style={{ fontFamily: "Outfit" }}>Restaurant Pulse</h1>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <StatCard Icon={IndianRupee} label="Gross Sales" value={`₹${data.gross_sales.toFixed(0)}`} tint="bg-[#E76F51]/10 text-[#E76F51]" />
        <StatCard Icon={ShoppingBag} label="Total Orders" value={data.total_orders} tint="bg-[#E9C46A]/40 text-[#92400E]" />
        <StatCard Icon={TrendingUp} label="Active Now" value={data.active_orders} tint="bg-[#10B981]/10 text-[#10B981]" />
        <StatCard Icon={CircleDollarSign} label="Completed" value={data.completed_orders} tint="bg-[#264653]/10 text-[#264653]" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 soft-shadow">
          <h3 className="text-sm font-bold uppercase tracking-widest text-[#9CA3AF] mb-4">Payment Split</h3>
          <div className="space-y-4">
            <PaymentRow label="UPI" value={data.upi_sales} total={data.gross_sales} color="#E76F51" />
            <PaymentRow label="Cash" value={data.cash_sales} total={data.gross_sales} color="#264653" />
          </div>
        </div>

        <div className="md:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 soft-shadow">
          <h3 className="text-sm font-bold uppercase tracking-widest text-[#9CA3AF] mb-4">Recent Orders</h3>
          {data.recent_orders.length === 0 ? (
            <p className="text-sm text-[#9CA3AF]">No orders yet today.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {data.recent_orders.map((o) => (
                <div key={o.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-[#264653]">Table {o.table_number} · {o.items.length} items</div>
                    <div className="text-xs text-[#9CA3AF]">{new Date(o.created_at).toLocaleTimeString()} · {o.payment_method.toUpperCase()}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black text-[#264653]">₹{o.total}</div>
                    <div className={`text-[10px] font-bold uppercase tracking-widest ${o.status === "completed" ? "text-[#065F46]" : "text-[#E76F51]"}`}>{o.status}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
