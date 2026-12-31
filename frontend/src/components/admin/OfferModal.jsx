import { useEffect, useState } from "react";
import Modal from "../common/Modal";
import Input from "../common/Input";
import Button from "../common/Button";
import { formatINR } from "../../utils/currency";
import { toLocalDateTimeInput } from "../../utils/time";

export default function OfferModal({ open, onClose, product, onApply, onRemove, loading }) {
  const [label, setLabel] = useState("");
  const [discountPercent, setDiscountPercent] = useState("15");
  const [expiresAt, setExpiresAt] = useState("");

  useEffect(() => {
    if (!open || !product) return;
    setLabel(product.offer?.label || "");
    setDiscountPercent(String(product.offer?.discountPercent || 15));
    setExpiresAt(product.offer?.expiresAt ? toLocalDateTimeInput(product.offer.expiresAt) : "");
  }, [open, product]);

  if (!product) return null;

  const pct = Number(discountPercent) || 0;
  const previewPaise =
    pct >= 1 && pct <= 90
      ? Math.round((product.mrpPaise * (100 - pct)) / 100)
      : product.mrpPaise;

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      label: label.trim() || undefined,
      discountPercent: Number(discountPercent),
      ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : {}),
    };
    onApply(product._id, payload);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Manage Product Offer"
      subtitle={product.name}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Offer Label"
          placeholder="e.g. Weekend 20% Off"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <Input
          label="Discount Percent (1–90)"
          type="number"
          min="1"
          max="90"
          required
          value={discountPercent}
          onChange={(e) => setDiscountPercent(e.target.value)}
          className="font-mono tabular-nums"
        />
        <Input
          label="Expires At (optional)"
          type="datetime-local"
          value={expiresAt}
          onChange={(e) => setExpiresAt(e.target.value)}
        />

        <div className="rounded-xl border border-white/10 bg-zinc-900/70 px-4 py-3 flex items-center justify-between text-sm">
          <span className="text-zinc-400">New Selling Price</span>
          <span className="font-mono font-bold text-orange-400 tabular-nums">
            {formatINR(previewPaise)}{" "}
            <span className="text-xs text-zinc-500 line-through font-normal">
              {formatINR(product.mrpPaise)}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          {product.offer ? (
            <Button
              variant="danger"
              size="sm"
              loading={loading}
              onClick={() => onRemove(product._id)}
            >
              Remove Offer
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
            <Button type="submit" loading={loading}>Apply Offer</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
