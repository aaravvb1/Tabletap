import { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { useActiveOrders } from "../hooks/useActiveOrders";
import { KDSTicket } from "../components/kitchen/KDSTicket";
import { LogOut, Languages, Loader2, ChefHat, Bell, BellOff } from "lucide-react";

function playOrderChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.13;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.4, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  } catch (e) {
    // Audio not available
  }
}

export default function Kitchen() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [lang, setLang] = useState("en");
  const [, tick] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const { orders, loading, advance } = useActiveOrders(4000);
  const prevOrderIds = useRef(null);

  useEffect(() => {
    if (user === null) return;
    if (!user) nav("/login");
  }, [user, nav]);

  useEffect(() => {
    const iv = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(iv);
  }, []);

  // Detect new orders and play chime
  useEffect(() => {
    if (loading) return;
    const currentIds = new Set(orders.map((o) => o.id));
    if (prevOrderIds.current === null) {
      prevOrderIds.current = currentIds;
      return;
    }
    const hasNew = [...currentIds].some((id) => !prevOrderIds.current.has(id));
    if (hasNew && soundEnabled) {
      playOrderChime();
    }
    prevOrderIds.current = currentIds;
  }, [orders, loading, soundEnabled]);

  const isHi = lang === "hi";
  const doLogout = async () => { await logout(); nav("/login"); };

  return (
    <div className="min-h-screen bg-[#F3F4F6]">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#264653] flex items-center justify-center">
            <ChefHat className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black text-[#264653]" style={{ fontFamily: "Outfit" }}>
              Kitchen Display <span className="text-[#E76F51]">·</span> {isHi ? "रसोई" : "KDS"}
            </h1>
            <p className="text-xs text-[#9CA3AF]">
              {orders.length} {isHi ? "सक्रिय ऑर्डर" : "active orders"} · {user?.name || "Kitchen"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            title={soundEnabled ? "Mute alerts" : "Unmute alerts"}
            onClick={() => setSoundEnabled((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 text-sm font-bold transition-all ${
              soundEnabled
                ? "border-[#E76F51] text-[#E76F51] bg-orange-50"
                : "border-gray-100 text-gray-400 hover:border-gray-300"
            }`}
          >
            {soundEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
          </button>
          <button
            data-testid="kds-lang-toggle"
            onClick={() => setLang(isHi ? "en" : "hi")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 border-gray-100 hover:border-[#E76F51] text-sm font-bold text-[#264653] transition-all"
          >
            <Languages className="w-4 h-4" />
            {isHi ? "अ" : "A"}
          </button>
          <button
            data-testid="kds-logout-btn"
            onClick={doLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 border-gray-100 hover:border-red-300 text-sm font-bold text-[#264653]"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="p-4 sm:p-6">
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-[#E76F51]" /></div>
        ) : orders.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-6xl mb-4">🍽️</div>
            <h2 className="text-2xl font-black text-[#264653]" style={{ fontFamily: "Outfit" }}>
              {isHi ? "कोई ऑर्डर नहीं" : "All caught up!"}
            </h2>
            <p className="text-sm text-[#4B5563] mt-1">
              {isHi ? "नए ऑर्डर आने पर यहाँ दिखेंगे।" : "New orders will appear here in real time."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {orders.map((o) => (
              <KDSTicket key={o.id} order={o} isHi={isHi} onAdvance={advance} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
