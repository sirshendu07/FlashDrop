import { Link } from "react-router-dom";
import { Zap } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-white/8 bg-[#09090B] pb-20 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500 text-zinc-950">
            <Zap className="h-4 w-4 fill-current" />
          </span>
          <span className="text-sm font-bold text-zinc-100">FlashDrop</span>
          <span className="text-xs text-zinc-500">• Atomic Drops & Commerce</span>
        </div>
        <div className="flex items-center gap-5 text-xs text-zinc-500">
          <Link to="/products" className="hover:text-zinc-200">Catalog</Link>
          <Link to="/flash-sales" className="hover:text-zinc-200">Flash Drops</Link>
          <Link to="/orders" className="hover:text-zinc-200">Orders</Link>
        </div>
      </div>
    </footer>
  );
}
