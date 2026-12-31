import Navbar from "./Navbar";
import MobileBottomNav from "./MobileBottomNav";
import Footer from "./Footer";
import CartDrawer from "../cart/CartDrawer";

export default function AppLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-[#FAFAFA]">
      <Navbar />
      <main className="flex-1 pb-20 md:pb-10">{children}</main>
      <Footer />
      <MobileBottomNav />
      <CartDrawer />
    </div>
  );
}
