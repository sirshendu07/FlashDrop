import {
  LayoutGrid,
  Cpu,
  Shirt,
  Home,
  Sparkles,
  BookOpen,
  Dumbbell,
  ShoppingBasket,
} from "lucide-react";
import { CATEGORIES, CATEGORY_LABELS } from "../../utils/constants";

const ICONS = {
  all: LayoutGrid,
  electronics: Cpu,
  fashion: Shirt,
  home: Home,
  beauty: Sparkles,
  books: BookOpen,
  sports: Dumbbell,
  groceries: ShoppingBasket,
};

export default function CategoryStrip({ active, onSelect }) {
  const items = [{ id: "", label: "All", icon: ICONS.all }].concat(
    CATEGORIES.map((cat) => ({
      id: cat,
      label: CATEGORY_LABELS[cat],
      icon: ICONS[cat] || LayoutGrid,
    }))
  );

  return (
    <div className="sticky top-16 z-30 border-b border-white/8 bg-zinc-950/90 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2.5">
          {items.map(({ id, label, icon: Icon }) => {
            const isActive = active === id;
            return (
              <button
                key={id || "all"}
                type="button"
                onClick={() => onSelect(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  isActive
                    ? "border-orange-500 bg-orange-500 text-zinc-950 shadow-md shadow-orange-500/20"
                    : "border-white/10 bg-[#111114] text-zinc-300 hover:border-orange-500/40 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
