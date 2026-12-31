import { useState } from "react";
import { Zap } from "lucide-react";
import Modal from "../common/Modal";
import Button from "../common/Button";
import { formatINR } from "../../utils/currency";

export default function FlashClaimModal({ sale, open, onClose, onSubmit, loading }) {
  const [address, setAddress] = useState("");

  if (!sale) return null;
  const product = sale.productId || {};

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!address.trim()) return;
    onSubmit(sale, address.trim());
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Claim Flash Drop Unit"
      subtitle="Limit 1 unit per user. Unpaid holds expire in 2 minutes."
    >
      <div className="mb-4 flex items-center gap-3 rounded-xl border border-white/10 bg-zinc-900/70 p-3">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-14 w-14 rounded-lg object-cover bg-zinc-800"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-zinc-100">{product.name}</p>
          <p className="font-mono text-base font-bold text-orange-400 tabular-nums">
            {formatINR(sale.flashPricePaise)}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">
            Shipping Address
          </label>
          <textarea
            rows={3}
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Flat/House no., Street, City, State, PIN"
            className="w-full rounded-xl bg-[#0C0C0E] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-orange-500/70 resize-none"
          />
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading} disabled={!address.trim()}>
            <Zap className="h-4 w-4 fill-current" /> Reserve Unit Now
          </Button>
        </div>
      </form>
    </Modal>
  );
}
