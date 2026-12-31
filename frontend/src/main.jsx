import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <App />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                background: "#18181B",
                color: "#FAFAFA",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "14px",
                fontSize: "13px",
              },
              success: { iconTheme: { primary: "#10B981", secondary: "#09090B" } },
              error: { iconTheme: { primary: "#F43F5E", secondary: "#09090B" } },
            }}
          />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
