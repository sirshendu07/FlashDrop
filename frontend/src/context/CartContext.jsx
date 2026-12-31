import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { cartApi } from "../api/cartApi";
import { useAuth } from "./AuthContext";
import { getErrorMessage } from "../utils/errors";

const EMPTY_CART = { items: [], itemCount: 0, subtotalPaise: 0 };
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const data = await cartApi.get();
      setCart(data);
    } catch {
      // silent on background refresh
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addItem = useCallback(
    async (productId, qty = 1, { openDrawer = true } = {}) => {
      if (!isAuthenticated) {
        toast.error("Please log in to add items to your cart");
        navigate("/login");
        return false;
      }
      try {
        const data = await cartApi.add(productId, qty);
        setCart(data);
        toast.success("Added to cart");
        if (openDrawer) setIsDrawerOpen(true);
        return true;
      } catch (err) {
        toast.error(getErrorMessage(err, "Could not add item"));
        return false;
      }
    },
    [isAuthenticated, navigate]
  );

  const updateItem = useCallback(
    async (productId, qty) => {
      const prev = cart;
      const nextItems =
        qty === 0
          ? prev.items.filter((i) => i.productId !== productId)
          : prev.items.map((i) =>
              i.productId === productId
                ? { ...i, qty, lineTotalPaise: i.pricePaise * qty, inStock: i.stock >= qty }
                : i
            );
      setCart({
        items: nextItems,
        itemCount: nextItems.reduce((s, i) => s + i.qty, 0),
        subtotalPaise: nextItems.reduce((s, i) => s + i.lineTotalPaise, 0),
      });

      try {
        const data = await cartApi.update(productId, qty);
        setCart(data);
      } catch (err) {
        setCart(prev);
        toast.error(getErrorMessage(err, "Could not update quantity"));
      }
    },
    [cart]
  );

  const removeItem = useCallback(
    async (productId) => {
      const prev = cart;
      const nextItems = prev.items.filter((i) => i.productId !== productId);
      setCart({
        items: nextItems,
        itemCount: nextItems.reduce((s, i) => s + i.qty, 0),
        subtotalPaise: nextItems.reduce((s, i) => s + i.lineTotalPaise, 0),
      });
      try {
        const data = await cartApi.remove(productId);
        setCart(data);
      } catch (err) {
        setCart(prev);
        toast.error(getErrorMessage(err, "Could not remove item"));
      }
    },
    [cart]
  );

  const clear = useCallback(async () => {
    try {
      const data = await cartApi.clear();
      setCart(data);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not clear cart"));
    }
  }, []);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        fetchCart,
        addItem,
        updateItem,
        removeItem,
        clear,
        resetLocalCart: () => setCart(EMPTY_CART),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
