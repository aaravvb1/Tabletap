import { Link } from "react-router-dom";
import { QrCode, ChefHat, LayoutDashboard, ArrowRight, Utensils, Flame } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../lib/api";

export default function Landing() {
  const [tables, setTables] = useState([]);

  useEffect(() => {
    // Fetch a demo table token for the "Try demo table" link
    api.get("/public/menu").catch(() => {});
    // We attempt to grab tables via a public quirk – but tables require admin.
    // Instead, use a hardcoded demo lookup via /public/tables? For now, provide login+admin path.
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <header className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[#E76F51] flex items-center justify-center brand-shadow">
            <Utensils className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-black tracking-tight text-[#264653]" style={{fontFamily:'Outfit'}}>
            TableTap<span className="text-[#E76F51]">QR</span>
          </span>
        </div>
        <Link
          data-testid="landing-login-link"
          to="/login"
          className="text-sm font-bold text-[#264653] hover:text-[#E76F51] transition-colors"
        >
          Staff Login →
        </Link>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-8 pb-20 grid md:grid-cols-2 gap-12 items-center">
        <div className="rise-in">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E9C46A]/30 text-[#92400E] text-xs font-bold tracking-wider uppercase mb-6">
            <Flame className="w-3.5 h-3.5" /> Built for Indian Eateries
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#264653] leading-[1.05]" style={{fontFamily:'Outfit'}}>
            Contactless ordering, <span className="text-[#E76F51]">from QR</span> to kitchen.
          </h1>
          <p className="mt-6 text-lg text-[#4B5563] leading-relaxed max-w-lg">
            Diners scan, order, and pay via UPI — the kitchen sees tickets in real-time with color-coded SLA flags. No app downloads, zero friction.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              data-testid="landing-owner-cta"
              to="/login"
              className="inline-flex items-center gap-2 bg-[#E76F51] hover:bg-[#D65D40] text-white font-bold py-3.5 px-6 rounded-xl transition-all brand-shadow hover:-translate-y-0.5"
            >
              Restaurant Login <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              data-testid="landing-demo-cta"
              to="/demo"
              className="inline-flex items-center gap-2 border-2 border-[#E5E7EB] hover:border-[#E76F51] text-[#264653] font-semibold py-3.5 px-6 rounded-xl transition-all"
            >
              Try a Demo Table
            </Link>
          </div>
        </div>

        <div className="rise-in">
          <div className="relative rounded-3xl overflow-hidden soft-shadow border border-gray-100">
            <img
              src="https://images.pexels.com/photos/32797056/pexels-photo-32797056.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
              alt="Indian thali"
              className="w-full h-[420px] object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-lg bg-white/95 flex items-center justify-center">
                  <QrCode className="w-6 h-6 text-[#E76F51]" />
                </div>
                <span className="text-xs uppercase tracking-widest font-bold text-white/80">Scan → Order → Pay</span>
              </div>
              <p className="text-2xl font-black" style={{fontFamily:'Outfit'}}>From table to tandoor in seconds.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature strip */}
      <section className="max-w-6xl mx-auto px-6 pb-24 grid md:grid-cols-3 gap-6">
        {[
          { icon: QrCode, title: "Zero-friction QR menu", body: "No app, no signup wall. Diners see the menu in under 2 seconds." },
          { icon: ChefHat, title: "Kitchen Display System", body: "Color-coded SLA flags — green under 10 min, red past 20 min." },
          { icon: LayoutDashboard, title: "Owner Dashboard", body: "Live gross sales, UPI vs Cash split, menu stock toggles." },
        ].map((f) => (
          <div key={f.title} className="bg-white rounded-2xl border border-gray-100 p-6 soft-shadow">
            <div className="w-11 h-11 rounded-xl bg-[#E76F51]/10 text-[#E76F51] flex items-center justify-center mb-4">
              <f.icon className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#264653] mb-1.5">{f.title}</h3>
            <p className="text-sm text-[#4B5563] leading-relaxed">{f.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
