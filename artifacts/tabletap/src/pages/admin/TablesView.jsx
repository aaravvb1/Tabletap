import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { QRCodeCanvas } from "qrcode.react";
import { Plus, Trash2, X } from "lucide-react";

export function TablesView() {
  const [tables, setTables] = useState([]);
  const [num, setNum] = useState("");
  const [busy, setBusy] = useState(false);
  const [showQR, setShowQR] = useState(null);
  const load = () => api.get("/tables").then((r) => setTables(r.data));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await api.post("/tables", { table_number: num }); setNum(""); load(); }
    catch (err) { alert(err.message); }
    finally { setBusy(false); }
  };
  const del = async (t) => {
    if (!window.confirm(`Delete table ${t.table_number}?`)) return;
    await api.delete(`/tables/${t.id}`); load();
  };
  const menuUrl = (token) => `${window.location.origin}/menu/${token}`;

  return (
    <>
      <div className="mb-6">
        <span className="text-xs font-bold uppercase tracking-widest text-[#9CA3AF]">Tables</span>
        <h1 className="text-4xl font-black text-[#264653] mt-1" style={{ fontFamily: "Outfit" }}>QR Code Ecosystem</h1>
        <p className="text-sm text-[#4B5563] mt-2">Each table gets a signed QR that securely opens its menu.</p>
      </div>

      <form onSubmit={add} className="flex gap-3 mb-8 max-w-md">
        <input
          data-testid="new-table-input"
          value={num}
          onChange={(e) => setNum(e.target.value)}
          placeholder="e.g. T6 or 12"
          required
          className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#E76F51]/40"
        />
        <button data-testid="add-table-btn" disabled={busy} className="bg-[#E76F51] hover:bg-[#D65D40] text-white font-bold px-5 py-2.5 rounded-xl inline-flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Table
        </button>
      </form>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {tables.map((t) => (
          <div key={t.id} className="bg-white rounded-2xl border border-gray-100 p-4 soft-shadow text-center">
            <div className="text-xs uppercase tracking-widest text-[#9CA3AF] font-bold">Table</div>
            <div className="text-3xl font-black text-[#264653] mb-3" style={{ fontFamily: "Outfit" }}>{t.table_number}</div>
            <div className="w-full aspect-square bg-white flex items-center justify-center rounded-xl border border-gray-100 mb-3">
              <QRCodeCanvas value={menuUrl(t.qr_token)} size={120} bgColor="#ffffff" fgColor="#264653" />
            </div>
            <div className="flex gap-2">
              <button data-testid={`view-qr-${t.id}`} onClick={() => setShowQR(t)} className="flex-1 bg-gray-100 hover:bg-gray-200 text-[#264653] text-xs font-bold py-2 rounded-lg">View</button>
              <button data-testid={`del-table-${t.id}`} onClick={() => del(t)} className="p-2 bg-red-50 text-red-500 rounded-lg"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>

      {showQR && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setShowQR(null)} />
          <div className="relative bg-white rounded-3xl p-8 text-center max-w-sm w-full">
            <button onClick={() => setShowQR(null)} className="absolute right-4 top-4 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"><X className="w-4 h-4" /></button>
            <div className="text-xs uppercase tracking-widest text-[#9CA3AF] font-bold">Scan for Table</div>
            <div className="text-4xl font-black text-[#264653] mb-4" style={{ fontFamily: "Outfit" }}>{showQR.table_number}</div>
            <div className="p-4 bg-white rounded-2xl inline-block">
              <QRCodeCanvas value={menuUrl(showQR.qr_token)} size={220} bgColor="#ffffff" fgColor="#264653" />
            </div>
            <p className="text-xs text-[#9CA3AF] mt-4 break-all">{menuUrl(showQR.qr_token).slice(0, 60)}...</p>
          </div>
        </div>
      )}
    </>
  );
}
