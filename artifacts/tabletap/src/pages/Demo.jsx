import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { Loader2 } from "lucide-react";

export default function Demo() {
  const nav = useNavigate();
  const [err, setErr] = useState("");
  useEffect(() => {
    api.get("/public/demo-table")
      .then((r) => nav(`/menu/${r.data.qr_token}`, { replace: true }))
      .catch((e) => setErr(e.message));
  }, [nav]);
  return (
    <div className="min-h-screen flex items-center justify-center">
      {err ? <p className="text-sm text-red-500">{err}</p> : <Loader2 className="w-6 h-6 animate-spin text-[#E76F51]" />}
    </div>
  );
}
