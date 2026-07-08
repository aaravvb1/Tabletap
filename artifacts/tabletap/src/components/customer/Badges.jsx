import { Flame } from "lucide-react";

export function VegBadge({ isVeg, className = "" }) {
  return (
    <span
      className={`${isVeg ? "veg-marker" : "non-veg-marker"} ${className}`}
      aria-label={isVeg ? "Veg" : "Non-Veg"}
    />
  );
}

export function SpiceDots({ level }) {
  if (!level) return null;
  return (
    <span className="inline-flex gap-0.5 items-center" title={`Spice ${level}/3`}>
      {[1, 2, 3].map((n) => (
        <Flame
          key={n}
          className={`w-3.5 h-3.5 ${n <= level ? "text-[#E76F51] fill-[#E76F51]" : "text-gray-300"}`}
        />
      ))}
    </span>
  );
}
