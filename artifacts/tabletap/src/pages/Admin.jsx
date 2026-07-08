import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { DashboardView } from "./admin/DashboardView";
import { MenuView } from "./admin/MenuView";
import { TablesView } from "./admin/TablesView";
import { OrdersView } from "./admin/OrdersView";
import {
  LayoutDashboard, Utensils, QrCode, LogOut, Loader2, ShoppingBag, ChefHat,
} from "lucide-react";

const TABS = [
  { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard, View: DashboardView },
  { id: "menu", label: "Menu", Icon: Utensils, View: MenuView },
  { id: "tables", label: "Tables & QR", Icon: QrCode, View: TablesView },
  { id: "orders", label: "Orders", Icon: ShoppingBag, View: OrdersView },
];

export default function Admin() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [tabId, setTabId] = useState("dashboard");

  useEffect(() => {
    if (user === null) return;
    if (!user) nav("/login");
    else if (user.role === "kitchen") nav("/kitchen");
  }, [user, nav]);

  const doLogout = async () => { await logout(); nav("/login"); };

  if (!user) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-[#E76F51]" /></div>;

  const ActiveView = TABS.find((t) => t.id === tabId)?.View || DashboardView;

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex">
      <aside className="w-60 bg-white border-r border-gray-100 hidden md:flex flex-col">
        <div className="px-5 py-5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#E76F51] flex items-center justify-center brand-shadow">
              <Utensils className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-black text-[#264653]" style={{ fontFamily: "Outfit" }}>
              TableTap<span className="text-[#E76F51]">QR</span>
            </span>
          </div>
        </div>
        <nav className="flex-1 py-4 space-y-1 px-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              data-testid={`admin-tab-${t.id}`}
              onClick={() => setTabId(t.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all ${tabId === t.id ? "bg-[#E76F51]/10 text-[#E76F51]" : "text-[#4B5563] hover:bg-gray-50"}`}
            >
              <t.Icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-gray-100 space-y-1">
          <button onClick={() => nav("/kitchen")} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[#4B5563] hover:bg-gray-50">
            <ChefHat className="w-4 h-4" /> Open KDS
          </button>
          <button data-testid="admin-logout-btn" onClick={doLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-[#4B5563] hover:bg-gray-50">
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </aside>

      <div className="md:hidden fixed top-0 inset-x-0 z-20 bg-white border-b border-gray-100 flex items-center justify-between px-4 py-3">
        <span className="text-lg font-black text-[#264653]" style={{ fontFamily: "Outfit" }}>
          TableTap<span className="text-[#E76F51]">QR</span>
        </span>
        <div className="flex gap-2">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTabId(t.id)} className={`p-2 rounded-lg ${tabId === t.id ? "bg-[#E76F51] text-white" : "text-[#4B5563]"}`}>
              <t.Icon className="w-4 h-4" />
            </button>
          ))}
          <button onClick={doLogout} className="p-2 rounded-lg text-[#4B5563]"><LogOut className="w-4 h-4" /></button>
        </div>
      </div>

      <main className="flex-1 md:pt-0 pt-16">
        <div className="max-w-6xl mx-auto p-5 md:p-10">
          <ActiveView />
        </div>
      </main>
    </div>
  );
}
