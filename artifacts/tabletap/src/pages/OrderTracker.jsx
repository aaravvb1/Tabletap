import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../lib/api";
import { CheckCircle2, ChefHat, Bell, Clock, Loader2 } from "lucide-react";

const STAGES = [
  { key: "accepted", label: "Order Received", Icon: CheckCircle2 },
  { key: "preparing", label: "Preparing", Icon: ChefHat },
  { key: "ready", label: "Ready to Serve", Icon: Bell },
  { key: "completed", label: "Served", Icon: CheckCircle2 },
];

export default function OrderTracker() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    const load = () => api.get(`/orders/${id}`).then((r) => alive && setOrder(r.data)).catch((e) => setErr(e.message));
    load();
    const iv = setInterval(load, 3500);
    return () => { alive = false; clearInterval(iv); };
  }, [id]);

  if (err) return <div className="p-10 text-center">Order not found.</div>;
  if (!order) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-[#E76F51]" /></div>;

  const stageIdx = Math.max(0, STAGES.findIndex((s) => s.key === order.status));

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <div className="max-w-md mx-auto min-h-screen bg-white shadow-2xl p-6">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E9C46A]/30 text-[#92400E] text-xs font-bold uppercase tracking-widest mb-3">
            Table {order.table_number} · {order.payment_method.toUpperCase()}
          </div>
          <h1 className="text-3xl font-black text-[#264653]" style={{fontFamily:'Outfit'}}>Order placed!</h1>
          <p className="text-sm text-[#4B5563] mt-1">We're tracking it for you in real-time.</p>
        </div>

        {/* Progress rail */}
        <div className="bg-gradient-to-br from-[#264653] to-[#1e3a44] rounded-3xl p-6 text-white mb-6">
          <div className="text-xs uppercase tracking-widest opacity-70 mb-3">Order #{order.id.slice(0, 6).toUpperCase()}</div>
          <div className="space-y-4">
            {STAGES.map((s, i) => {
              const active = i <= stageIdx;
              return (
                <div key={s.key} className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${active ? "bg-[#E76F51]" : "bg-white/10"}`}>
                    <s.Icon className={`w-4 h-4 ${active ? "text-white" : "text-white/40"}`} />
                  </div>
                  <div className="flex-1">
                    <div className={`text-sm font-bold ${active ? "text-white" : "text-white/50"}`}>{s.label}</div>
                  </div>
                  {i === stageIdx && order.status !== "completed" && (
                    <span className="text-[10px] uppercase tracking-widest font-bold text-[#E9C46A]">In progress</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Items */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 soft-shadow">
          <h3 className="text-sm font-bold uppercase tracking-widest text-[#9CA3AF] mb-3">Your Items</h3>
          <div className="space-y-2.5">
            {order.items.map((it) => (
              <div key={`${it.menu_item_id}-${it.name}`} className="flex justify-between text-sm">
                <span className="text-[#264653]"><span className="font-bold">{it.quantity}×</span> {it.name}</span>
                <span className="font-black text-[#264653]">₹{it.price * it.quantity}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-100 mt-4 pt-3 flex justify-between">
            <span className="text-sm font-bold text-[#4B5563]">Total</span>
            <span className="text-xl font-black text-[#264653]">₹{order.total}</span>
          </div>
        </div>

        <Link to="/" data-testid="order-home-link" className="mt-6 block text-center text-sm font-bold text-[#E76F51]">Back to home</Link>
      </div>
    </div>
  );
}
