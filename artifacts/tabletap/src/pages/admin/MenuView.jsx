import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { Loader2, Plus, Trash2, X } from "lucide-react";

function AddItemModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    name: "", name_hi: "", description: "", price: "", category: "Main Course",
    is_veg: true, spice_level: 1, image_url: "",
  });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/menu", { ...form, price: parseFloat(form.price) });
      onSaved();
    } catch (err) { alert(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <form onSubmit={submit} className="relative bg-white rounded-2xl p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-xl font-black text-[#264653]" style={{ fontFamily: "Outfit" }}>New Menu Item</h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"><X className="w-4 h-4" /></button>
        </div>
        <div className="space-y-3">
          <input data-testid="new-item-name" required placeholder="Name (English)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#E76F51]/40" />
          <input placeholder="Name (Hindi)" value={form.name_hi} onChange={(e) => setForm({ ...form, name_hi: e.target.value })} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#E76F51]/40" />
          <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#E76F51]/40" />
          <div className="grid grid-cols-2 gap-3">
            <input data-testid="new-item-price" required type="number" step="0.01" placeholder="Price (₹)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#E76F51]/40" />
            <input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#E76F51]/40" />
          </div>
          <input placeholder="Image URL (optional)" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#E76F51]/40" />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-[#9CA3AF] mb-1.5">Type</label>
              <div className="flex gap-2">
                <button type="button" onClick={() => setForm({ ...form, is_veg: true })} className={`flex-1 py-2 rounded-lg text-xs font-black uppercase ${form.is_veg ? "bg-[#10B981] text-white" : "bg-gray-100 text-[#4B5563]"}`}>Veg</button>
                <button type="button" onClick={() => setForm({ ...form, is_veg: false })} className={`flex-1 py-2 rounded-lg text-xs font-black uppercase ${!form.is_veg ? "bg-red-500 text-white" : "bg-gray-100 text-[#4B5563]"}`}>Non-Veg</button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-[#9CA3AF] mb-1.5">Spice ({form.spice_level})</label>
              <input type="range" min="0" max="3" value={form.spice_level} onChange={(e) => setForm({ ...form, spice_level: parseInt(e.target.value) })} className="w-full" />
            </div>
          </div>
        </div>
        <button data-testid="save-new-item-btn" disabled={busy} type="submit" className="w-full mt-5 bg-[#E76F51] hover:bg-[#D65D40] disabled:opacity-60 text-white font-bold py-3 rounded-xl brand-shadow">
          {busy ? "Saving..." : "Save Item"}
        </button>
      </form>
    </div>
  );
}

export function MenuView() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const load = () => api.get("/menu").then((r) => setItems(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const toggleStock = async (it) => { await api.put(`/menu/${it.id}`, { in_stock: !it.in_stock }); load(); };
  const toggleFeatured = async (it) => { await api.put(`/menu/${it.id}`, { is_featured: !it.is_featured }); load(); };
  const del = async (it) => {
    if (!window.confirm(`Delete ${it.name}?`)) return;
    await api.delete(`/menu/${it.id}`); load();
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#9CA3AF]">Menu</span>
          <h1 className="text-4xl font-black text-[#264653] mt-1" style={{ fontFamily: "Outfit" }}>Your Menu Matrix</h1>
        </div>
        <button data-testid="menu-add-btn" onClick={() => setShowAdd(true)} className="inline-flex items-center gap-2 bg-[#E76F51] hover:bg-[#D65D40] text-white font-bold py-2.5 px-4 rounded-xl brand-shadow">
          <Plus className="w-4 h-4" /> Add Item
        </button>
      </div>

      {loading ? <Loader2 className="w-6 h-6 animate-spin text-[#E76F51]" /> : (
        <div className="bg-white rounded-2xl border border-gray-100 soft-shadow divide-y divide-gray-100">
          {items.map((it) => (
            <div key={it.id} className="flex items-center gap-4 p-4">
              <img src={it.image_url || "https://images.pexels.com/photos/674574/pexels-photo-674574.jpeg?w=200"} alt="" className="w-16 h-16 rounded-xl object-cover" />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className={it.is_veg ? "veg-marker" : "non-veg-marker"} />
                  <span className="text-xs uppercase tracking-widest text-[#9CA3AF] font-bold">{it.category}</span>
                </div>
                <div className="font-bold text-[#264653]">{it.name}</div>
                <div className="text-xs text-[#4B5563]">₹{it.price}</div>
              </div>
              <button
                data-testid={`toggle-featured-${it.id}`}
                onClick={() => toggleFeatured(it)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${it.is_featured ? "bg-[#E9C46A]/30 text-[#92400E]" : "bg-gray-50 text-[#9CA3AF]"}`}
              >
                {it.is_featured ? "★ Featured" : "☆ Feature"}
              </button>
              <button
                data-testid={`toggle-stock-${it.id}`}
                onClick={() => toggleStock(it)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${it.in_stock ? "bg-[#10B981]/10 text-[#065F46]" : "bg-red-50 text-red-600"}`}
              >
                {it.in_stock ? "In Stock" : "Out of Stock"}
              </button>
              <button data-testid={`delete-item-${it.id}`} onClick={() => del(it)} className="p-2 text-[#9CA3AF] hover:text-red-500">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {showAdd && <AddItemModal onClose={() => setShowAdd(false)} onSaved={() => { load(); setShowAdd(false); }} />}
    </>
  );
}
