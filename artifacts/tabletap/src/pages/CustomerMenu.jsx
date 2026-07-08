import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api, formatApiError } from "../lib/api";
import { VegBadge, SpiceDots } from "../components/customer/Badges";
import { FeaturedCarousel } from "../components/customer/FeaturedCarousel";
import { placeOrderApi } from "../hooks/useCart";
import { ArrowLeft, Plus, Minus, ShoppingBag, Loader2, ChevronRight, X, Search } from "lucide-react";

export default function CustomerMenu() {
  const { token } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [cart, setCart] = useState({}); // { itemId: qty }
  const [vegOnly, setVegOnly] = useState(false);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("All");
  const [showCart, setShowCart] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [payment, setPayment] = useState("upi");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    api.get(`/public/table/${token}`)
      .then((r) => setData(r.data))
      .catch((e) => setError(formatApiError(e)));
  }, [token]);

  const menu = data?.menu || [];
  const featured = useMemo(() => menu.filter((m) => m.is_featured && m.in_stock), [menu]);
  const categories = useMemo(() => ["All", ...Array.from(new Set(menu.map((m) => m.category)))], [menu]);

  const filtered = useMemo(() => {
    return menu.filter((m) => {
      if (vegOnly && !m.is_veg) return false;
      if (category !== "All" && m.category !== category) return false;
      if (q && !m.name.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [menu, vegOnly, category, q]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .map(([id, qty]) => ({ item: menu.find((m) => m.id === id), qty }))
      .filter((c) => c.item && c.qty > 0);
  }, [cart, menu]);

  const total = cartItems.reduce((s, c) => s + c.item.price * c.qty, 0);
  const totalCount = cartItems.reduce((s, c) => s + c.qty, 0);

  const inc = (id) => setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
  const dec = (id) => setCart((c) => {
    const q = (c[id] || 0) - 1;
    const next = { ...c };
    if (q <= 0) delete next[id]; else next[id] = q;
    return next;
  });

  const placeOrder = async () => {
    setPlacing(true);
    try {
      const items = cartItems.map(({ item, qty }) => ({
        menu_item_id: item.id,
        name: item.name,
        name_hi: item.name_hi || "",
        price: item.price,
        quantity: qty,
        modifiers: [],
        is_veg: item.is_veg,
      }));
      const { data: order } = await api.post("/orders", {
        table_token: token,
        items,
        customer_phone: phone,
        customer_name: name,
        payment_method: payment,
      });
      nav(`/order/${order.id}`);
    } catch (e) {
      alert(formatApiError(e));
    } finally {
      setPlacing(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md text-center">
          <div className="text-5xl mb-3">🚫</div>
          <h1 className="text-2xl font-black text-[#264653] mb-2">Invalid QR Code</h1>
          <p className="text-[#4B5563] mb-6">{error}</p>
          <Link to="/" className="text-[#E76F51] font-bold">Go home →</Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#E76F51]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <div className="max-w-md mx-auto min-h-screen bg-white shadow-2xl overflow-x-hidden relative pb-24">
        {/* Header */}
        <div className="relative h-40 overflow-hidden">
          <img
            src="https://images.pexels.com/photos/32797056/pexels-photo-32797056.jpeg?auto=compress&cs=tinysrgb&w=800"
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#264653]/95 via-[#264653]/50 to-transparent" />
          <div className="relative p-5 flex items-start justify-between h-full">
            <Link to="/" className="w-9 h-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center" data-testid="menu-back-btn">
              <ArrowLeft className="w-4 h-4 text-[#264653]" />
            </Link>
            <span className="px-3 py-1.5 rounded-full bg-white/90 backdrop-blur text-[#264653] text-xs font-bold">
              Table {data.table.table_number}
            </span>
          </div>
          <div className="absolute bottom-4 left-5 right-5 text-white">
            <p className="text-xs uppercase tracking-widest font-bold text-white/80">TableTap QR</p>
            <h1 className="text-3xl font-black leading-tight" style={{fontFamily:'Outfit'}}>What are you craving?</h1>
          </div>
        </div>

        {/* Featured Carousel — Chef's Picks */}
        <FeaturedCarousel items={featured} onAdd={inc} />

        {/* Filters */}
        <div className="px-5 pt-5 sticky top-0 bg-white z-10 border-b border-gray-100">
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              data-testid="menu-search-input"
              type="text"
              placeholder="Search menu..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E76F51]/40"
            />
          </div>
          <div className="flex items-center gap-2 pb-3">
            <button
              data-testid="menu-veg-toggle"
              onClick={() => setVegOnly(!vegOnly)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${vegOnly ? "bg-[#10B981]/10 text-[#065F46] border-2 border-[#10B981]" : "bg-gray-50 text-[#4B5563] border-2 border-transparent"}`}
            >
              <span className="veg-marker" style={{width: 12, height: 12}} />
              Veg Only
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-3 no-scrollbar">
            {categories.map((c) => (
              <button
                key={c}
                data-testid={`menu-cat-${c}`}
                onClick={() => setCategory(c)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${category === c ? "bg-[#264653] text-white" : "bg-gray-50 text-[#4B5563] hover:bg-gray-100"}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Menu list */}
        <div className="p-5 space-y-4">
          {filtered.map((m) => {
            const qty = cart[m.id] || 0;
            return (
              <div key={m.id} data-testid={`menu-item-${m.id}`} className="flex gap-3 p-3 bg-white rounded-2xl border border-gray-100 soft-shadow rise-in">
                <img src={m.image_url || "https://images.pexels.com/photos/674574/pexels-photo-674574.jpeg?w=200"} alt={m.name} className="w-24 h-24 rounded-xl object-cover flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <VegBadge isVeg={m.is_veg} />
                    {m.spice_level > 0 && <SpiceDots level={m.spice_level} />}
                  </div>
                  <h3 className="font-bold text-[#264653] text-base leading-tight">{m.name}</h3>
                  <p className="text-xs text-[#4B5563] leading-snug line-clamp-2 mt-0.5">{m.description}</p>
                  <div className="flex items-end justify-between mt-2">
                    <span className="font-black text-[#264653] text-lg">₹{m.price}</span>
                    {!m.in_stock ? (
                      <span className="text-xs font-bold text-red-500 bg-red-50 px-2 py-1 rounded-md">Out of Stock</span>
                    ) : qty === 0 ? (
                      <button
                        data-testid={`add-btn-${m.id}`}
                        onClick={() => inc(m.id)}
                        className="bg-[#E76F51] hover:bg-[#D65D40] text-white font-bold px-4 py-1.5 rounded-lg text-xs uppercase tracking-wider transition-all"
                      >
                        Add +
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 bg-[#E76F51] rounded-lg px-1 py-1">
                        <button data-testid={`dec-btn-${m.id}`} onClick={() => dec(m.id)} className="w-7 h-7 text-white flex items-center justify-center"><Minus className="w-3.5 h-3.5" /></button>
                        <span className="text-white font-black text-sm w-4 text-center">{qty}</span>
                        <button data-testid={`inc-btn-${m.id}`} onClick={() => inc(m.id)} className="w-7 h-7 text-white flex items-center justify-center"><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && <div className="text-center text-sm text-[#9CA3AF] py-10">No items match your filters.</div>}
        </div>

        {/* Cart floating button */}
        {totalCount > 0 && !showCart && !checkout && (
          <button
            data-testid="open-cart-btn"
            onClick={() => setShowCart(true)}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 bg-[#264653] hover:bg-[#1e3a44] text-white font-bold rounded-2xl px-6 py-3.5 brand-shadow flex items-center gap-4 w-[92%] max-w-md"
          >
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              <span>{totalCount} {totalCount === 1 ? "item" : "items"}</span>
            </div>
            <div className="flex-1 flex items-center justify-end gap-2">
              <span className="font-black">₹{total}</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </button>
        )}

        {/* Cart Sheet */}
        {showCart && (
          <div className="fixed inset-0 z-40 flex items-end justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={() => setShowCart(false)} />
            <div className="relative w-full max-w-md bg-white rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-black text-[#264653]" style={{fontFamily:'Outfit'}}>Your Order</h2>
                <button data-testid="close-cart-btn" onClick={() => setShowCart(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3 mb-5">
                {cartItems.map(({ item, qty }) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <VegBadge isVeg={item.is_veg} />
                    <div className="flex-1">
                      <div className="text-sm font-bold text-[#264653]">{item.name}</div>
                      <div className="text-xs text-[#4B5563]">₹{item.price} × {qty}</div>
                    </div>
                    <div className="flex items-center gap-2 bg-gray-100 rounded-lg px-1 py-1">
                      <button onClick={() => dec(item.id)} className="w-6 h-6 flex items-center justify-center text-[#264653]"><Minus className="w-3 h-3" /></button>
                      <span className="text-xs font-black w-4 text-center">{qty}</span>
                      <button onClick={() => inc(item.id)} className="w-6 h-6 flex items-center justify-center text-[#264653]"><Plus className="w-3 h-3" /></button>
                    </div>
                    <div className="text-sm font-black text-[#264653] w-14 text-right">₹{item.price * qty}</div>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-100 pt-4 flex items-center justify-between mb-4">
                <span className="text-sm font-bold text-[#4B5563]">Total</span>
                <span className="text-2xl font-black text-[#264653]">₹{total}</span>
              </div>
              <button
                data-testid="checkout-btn"
                onClick={() => { setShowCart(false); setCheckout(true); }}
                className="w-full bg-[#E76F51] hover:bg-[#D65D40] text-white font-bold py-3.5 rounded-xl brand-shadow"
              >
                Proceed to Checkout →
              </button>
            </div>
          </div>
        )}

        {/* Checkout Sheet */}
        {checkout && (
          <div className="fixed inset-0 z-40 flex items-end justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={() => setCheckout(false)} />
            <div className="relative w-full max-w-md bg-white rounded-t-3xl p-5">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-black text-[#264653]" style={{fontFamily:'Outfit'}}>Checkout</h2>
                <button onClick={() => setCheckout(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-[#9CA3AF] mb-1.5">Your Name (optional)</label>
                  <input
                    data-testid="checkout-name-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E76F51]/40"
                    placeholder="e.g. Aarav"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-[#9CA3AF] mb-1.5">Phone Number *</label>
                  <input
                    data-testid="checkout-phone-input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E76F51]/40"
                    placeholder="10-digit phone"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-[#9CA3AF] mb-1.5">Payment Method</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "upi", label: "Pay via UPI", sub: "GPay, PhonePe, Paytm" },
                      { id: "cash", label: "Pay at Counter", sub: "Cash / card on serve" },
                    ].map((p) => (
                      <button
                        key={p.id}
                        data-testid={`pay-${p.id}-btn`}
                        type="button"
                        onClick={() => setPayment(p.id)}
                        className={`text-left p-3 rounded-xl border-2 transition-all ${payment === p.id ? "border-[#E76F51] bg-[#E76F51]/5" : "border-gray-100 bg-gray-50"}`}
                      >
                        <div className="text-sm font-bold text-[#264653]">{p.label}</div>
                        <div className="text-[10px] text-[#9CA3AF] mt-0.5">{p.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-gray-100 pt-4 flex items-center justify-between mb-4">
                <span className="text-sm font-bold text-[#4B5563]">Amount to pay</span>
                <span className="text-2xl font-black text-[#264653]">₹{total}</span>
              </div>

              <button
                data-testid="place-order-btn"
                disabled={placing || !phone || phone.length < 6}
                onClick={placeOrder}
                className="w-full bg-[#E76F51] hover:bg-[#D65D40] disabled:opacity-60 text-white font-bold py-3.5 rounded-xl brand-shadow inline-flex items-center justify-center gap-2"
              >
                {placing && <Loader2 className="w-4 h-4 animate-spin" />}
                {payment === "upi" ? `Pay ₹${total} via UPI` : `Place Order · ₹${total}`}
              </button>
              <p className="text-[10px] text-center text-[#9CA3AF] mt-3">Mock payment for demo. No real charges.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
