import { Sparkles, Plus } from "lucide-react";
import { VegBadge } from "./Badges";

export function FeaturedCarousel({ items, onAdd }) {
  if (!items?.length) return null;
  return (
    <div className="pt-5 pb-2" data-testid="featured-carousel">
      <div className="px-5 flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#E76F51]" />
          <h2 className="text-lg font-black text-[#264653]" style={{ fontFamily: "Outfit" }}>
            Chef's Picks
          </h2>
        </div>
        <span className="text-[10px] uppercase tracking-widest font-bold text-[#9CA3AF]">Today's Specials</span>
      </div>
      <div className="flex gap-3 overflow-x-auto no-scrollbar px-5 pb-2">
        {items.map((m) => (
          <button
            key={m.id}
            data-testid={`featured-${m.id}`}
            onClick={() => onAdd(m.id)}
            className="shrink-0 w-52 text-left bg-white rounded-2xl border border-gray-100 soft-shadow overflow-hidden hover:-translate-y-0.5 transition-all rise-in"
          >
            <div className="relative h-28 overflow-hidden">
              <img src={m.image_url} alt={m.name} className="w-full h-full object-cover" />
              <div className="absolute top-2 left-2"><VegBadge isVeg={m.is_veg} /></div>
              <div className="absolute top-2 right-2 bg-[#E9C46A] text-[#92400E] text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full">
                Featured
              </div>
            </div>
            <div className="p-3">
              <div className="font-bold text-sm text-[#264653] leading-tight truncate">{m.name}</div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="font-black text-[#264653]">₹{m.price}</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#E76F51] uppercase tracking-widest">
                  <Plus className="w-3 h-3" /> Add
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
