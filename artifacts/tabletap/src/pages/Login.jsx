import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { formatApiError } from "../lib/api";
import { Utensils, Loader2 } from "lucide-react";

export default function Login() {
  const { login, user } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("admin@tabletap.in");
  const [password, setPassword] = useState("admin123");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) nav(user.role === "kitchen" ? "/kitchen" : "/admin", { replace: true });
  }, [user, nav]);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const u = await login(email, password);
      nav(u.role === "kitchen" ? "/kitchen" : "/admin", { replace: true });
    } catch (e) {
      setErr(formatApiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center px-4">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url(https://images.unsplash.com/photo-1622021142947-da7dedc7c39a?crop=entropy&cs=srgb&fm=jpg&w=1600&q=85)" }}
      />
      <div className="absolute inset-0 bg-[#264653]/60 backdrop-blur-sm" />

      <div className="relative w-full max-w-md bg-white rounded-3xl p-8 sm:p-10 soft-shadow border border-gray-100 rise-in">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-[#E76F51] flex items-center justify-center brand-shadow">
            <Utensils className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-black tracking-tight text-[#264653]" style={{fontFamily:'Outfit'}}>
            TableTap<span className="text-[#E76F51]">QR</span>
          </span>
        </div>

        <h1 className="text-3xl font-black text-[#264653] mb-1.5" style={{fontFamily:'Outfit'}}>Welcome back.</h1>
        <p className="text-sm text-[#4B5563] mb-8">Sign in to your restaurant workspace.</p>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-[#9CA3AF] mb-2">Email</label>
            <input
              data-testid="login-email-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 text-[#264653] rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E76F51]/50 focus:border-[#E76F51] transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-[#9CA3AF] mb-2">Password</label>
            <input
              data-testid="login-password-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 text-[#264653] rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E76F51]/50 focus:border-[#E76F51] transition-all"
              required
            />
          </div>

          {err && (
            <div data-testid="login-error" className="text-sm font-medium text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{err}</div>
          )}

          <button
            data-testid="login-submit-btn"
            type="submit"
            disabled={busy}
            className="w-full bg-[#E76F51] hover:bg-[#D65D40] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold py-3.5 px-6 rounded-xl transition-all brand-shadow hover:-translate-y-0.5 inline-flex items-center justify-center gap-2"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {busy ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 text-xs text-[#9CA3AF] leading-relaxed">
          <p className="font-bold text-[#4B5563] mb-1">Demo credentials</p>
          <p>Admin: <span className="font-mono text-[#264653]">admin@tabletap.in / admin123</span></p>
          <p>Kitchen: <span className="font-mono text-[#264653]">kitchen@tabletap.in / kitchen123</span></p>
        </div>
      </div>
    </div>
  );
}
