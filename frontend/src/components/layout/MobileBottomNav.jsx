import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Home,
  Zap,
  ShoppingBag,
  Package,
  User,
  ShieldCheck,
  Settings,
  LogOut,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

export default function MobileBottomNav() {
  const { isAuthenticated, isAdmin, logout } = useAuth();
  const { cart, openDrawer } = useCart();
  const [accountOpen, setAccountOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setAccountOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const linkClass = ({ isActive }) =>
    `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
      isActive ? "text-orange-400" : "text-zinc-500"
    }`;

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 h-16 border-t border-white/10 bg-zinc-950/90 backdrop-blur-xl md:hidden">
      <NavLink to="/" end className={linkClass}>
        <Home className="h-5 w-5" />
        <span>Home</span>
      </NavLink>
      <NavLink to="/flash-sales" className={linkClass}>
        <Zap className="h-5 w-5" />
        <span>Drops</span>
      </NavLink>
      <button
        type="button"
        onClick={openDrawer}
        className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-zinc-500"
      >
        <div className="relative">
          <ShoppingBag className="h-5 w-5" />
          {cart.itemCount > 0 && (
            <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 font-mono text-[9px] font-bold text-zinc-950">
              {cart.itemCount}
            </span>
          )}
        </div>
        <span>Cart</span>
      </button>
      <NavLink to="/orders" className={linkClass}>
        <Package className="h-5 w-5" />
        <span>Orders</span>
      </NavLink>

      {isAuthenticated ? (
        <div className="relative flex items-center justify-center" ref={menuRef}>
          <button
            type="button"
            onClick={() => setAccountOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              accountOpen ? "text-orange-400" : "text-zinc-500"
            }`}
          >
            {isAdmin ? <ShieldCheck className="h-5 w-5" /> : <User className="h-5 w-5" />}
            <span>{isAdmin ? "Admin" : "Account"}</span>
          </button>

          {accountOpen && (
            <div className="absolute bottom-14 right-2 w-44 rounded-2xl border border-white/10 bg-[#141418] p-1.5 shadow-2xl">
              <Link
                to="/settings"
                onClick={() => setAccountOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/6"
              >
                <Settings className="h-4 w-4 text-zinc-400" /> Settings
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setAccountOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-orange-400 hover:bg-orange-500/10"
                >
                  <ShieldCheck className="h-4 w-4" /> Seller Studio
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  setAccountOpen(false);
                  logout();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
              >
                <LogOut className="h-4 w-4" /> Log out
              </button>
            </div>
          )}
        </div>
      ) : (
        <NavLink to="/login" className={linkClass}>
          <User className="h-5 w-5" />
          <span>Login</span>
        </NavLink>
      )}
    </nav>
  );
}
