import { VegBadge } from "../customer/Badges";

const NEXT_STATUS = { accepted: "preparing", preparing: "ready", ready: "completed" };
const NEXT_ACTION_EN = { accepted: "Start Preparing", preparing: "Mark Ready", ready: "Mark Served" };
const NEXT_ACTION_HI = { accepted: "बनाना शुरू करें", preparing: "तैयार", ready: "परोसा गया" };

function minutesSince(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 60000;
  return Math.max(0, diff);
}

function slaClass(mins, status) {
  if (status === "ready") return { border: "border-t-[#10B981]", bg: "bg-[#D1FAE5]", text: "text-[#065F46]", label: "READY" };
  if (mins < 10) return { border: "border-t-[#10B981]", bg: "bg-white", text: "text-[#065F46]", label: "ON TIME" };
  if (mins < 20) return { border: "border-t-[#F59E0B]", bg: "bg-[#FEF3C7]", text: "text-[#92400E]", label: "DELAYED" };
  return { border: "border-t-[#EF4444]", bg: "bg-[#FEE2E2]", text: "text-[#991B1B]", label: "CRITICAL", pulse: true };
}

export function KDSTicket({ order, isHi, onAdvance }) {
  const mins = minutesSince(order.created_at);
  const sla = slaClass(mins, order.status);
  const nextLabel = isHi ? NEXT_ACTION_HI[order.status] : NEXT_ACTION_EN[order.status];
  const nextStatus = NEXT_STATUS[order.status];

  return (
    <div
      data-testid={`kds-ticket-${order.id}`}
      className={`flex flex-col rounded-xl shadow-md border-t-8 ${sla.border} ${sla.bg} overflow-hidden ${sla.pulse ? "pulse-critical" : ""} rise-in`}
    >
      <div className="px-4 pt-3 pb-2 flex items-center justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-widest font-bold text-[#9CA3AF]">{isHi ? "टेबल" : "Table"}</div>
          <div className="text-2xl font-black text-[#264653]" style={{ fontFamily: "Outfit" }}>{order.table_number}</div>
        </div>
        <div className="text-right">
          <div className={`text-3xl font-black tabular-nums tracking-tight ${sla.text}`}>
            {Math.floor(mins)}<span className="text-sm">m</span>
          </div>
          <div className={`text-[10px] font-black uppercase tracking-widest ${sla.text}`}>{sla.label}</div>
        </div>
      </div>

      <div className="px-4 py-2 border-t border-gray-100 flex-1">
        <ul className="space-y-1.5">
          {order.items.map((it) => (
            <li key={`${order.id}-${it.menu_item_id}`} className="flex items-start gap-2">
              <VegBadge isVeg={it.is_veg} className="mt-0.5" />
              <div className="flex-1 leading-snug">
                <div className="text-sm font-bold text-[#264653]">
                  {it.quantity}× {isHi && it.name_hi ? it.name_hi : it.name}
                </div>
                {it.modifiers?.length > 0 && (
                  <div className="text-[10px] text-[#4B5563]">+ {it.modifiers.join(", ")}</div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="p-3 border-t border-gray-100">
        <button
          data-testid={`kds-advance-${order.id}`}
          onClick={() => onAdvance(order, nextStatus)}
          className="w-full py-3 text-sm font-black uppercase tracking-wider rounded-lg bg-[#264653] hover:bg-[#1e3a44] text-white transition-transform active:scale-95"
        >
          {nextLabel} →
        </button>
      </div>
    </div>
  );
}
