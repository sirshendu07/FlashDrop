import { NavLink } from "react-router-dom";
import { Home, Zap, ShoppingBag, Package, User, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

export default function MobileBottomNav() {
  const { isAuthenticated, isAdmin } = useAuth();
  const { cart, openDrawer } = useCart();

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
      <NavLink
        to={isAdmin ? "/admin" : isAuthenticated ? "/orders" : "/login"}
        className={linkClass}
      >
        {isAdmin ? <ShieldCheck className="h-5 w-5" /> : <User className="h-5 w-5" />}
        <span>{isAdmin ? "Admin" : "Account"}</span>
      </NavLink>
    </nav>
  );
}
