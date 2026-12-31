import { useState } from "react";
import { Plus, Pencil, Trash2, Tag, Package } from "lucide-react";
import toast from "react-hot-toast";
import { productApi } from "../../api/productApi";
import { formatINR } from "../../utils/currency";
import { getErrorMessage } from "../../utils/errors";
import Button from "../common/Button";
import Badge from "../common/Badge";
import EmptyState from "../common/EmptyState";
import ProductFormModal from "./ProductFormModal";
import OfferModal from "./OfferModal";

export default function AdminProductsTab({ products, onRefresh }) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [offerTarget, setOfferTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (formData, id) => {
    setSaving(true);
    try {
      if (id) {
        await productApi.update(id, formData);
        toast.success("Product updated");
      } else {
        await productApi.create(formData);
        toast.success("Product created");
      }
      setFormOpen(false);
      setEditing(null);
      onRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Save failed"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return;
    try {
      await productApi.remove(product._id);
      toast.success("Product deleted");
      onRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Delete failed"));
    }
  };

  const handleApplyOffer = async (id, payload) => {
    setSaving(true);
    try {
      await productApi.setOffer(id, payload);
      toast.success("Offer applied");
      setOfferTarget(null);
      onRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not apply offer"));
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveOffer = async (id) => {
    setSaving(true);
    try {
      await productApi.setOffer(id, { remove: true });
      toast.success("Offer removed");
      setOfferTarget(null);
      onRefresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not remove offer"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-50">My Products</h2>
          <p className="text-xs text-zinc-400">Only products created by your admin account.</p>
        </div>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }} size="sm">
          <Plus className="h-4 w-4" /> New Product
        </Button>
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products yet"
          description="Create your first product to list it in the catalog or launch a Flash Drop."
          actionLabel="Create Product"
          onAction={() => { setEditing(null); setFormOpen(true); }}
        />
      ) : (
        <div className="grid gap-3">
          {products.map((p) => (
            <div
              key={p._id}
              className="obsidian-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <img
                src={p.imageUrl}
                alt={p.name}
                className="h-16 w-16 rounded-xl object-cover bg-zinc-900 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-zinc-100 truncate">{p.name}</h3>
                  <Badge tone="neutral">{p.category}</Badge>
                  {p.offer && <Badge tone="orange">{p.offer.discountPercent}% Off</Badge>}
                  {!p.isActive && <Badge tone="rose">Inactive</Badge>}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-zinc-400 font-mono tabular-nums">
                  <span className="text-zinc-100 font-semibold">{formatINR(p.pricePaise)}</span>
                  {p.mrpPaise > p.pricePaise && (
                    <span className="line-through text-zinc-500">{formatINR(p.mrpPaise)}</span>
                  )}
                  <span className={p.stock === 0 ? "text-rose-400" : "text-emerald-400"}>
                    Stock: {p.stock}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="secondary" size="sm" onClick={() => setOfferTarget(p)}>
                  <Tag className="h-3.5 w-3.5" /> Offer
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => { setEditing(p); setFormOpen(true); }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button variant="danger" size="sm" onClick={() => handleDelete(p)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ProductFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        product={editing}
        onSubmit={handleSave}
        loading={saving}
      />

      <OfferModal
        open={Boolean(offerTarget)}
        onClose={() => setOfferTarget(null)}
        product={offerTarget}
        onApply={handleApplyOffer}
        onRemove={handleRemoveOffer}
        loading={saving}
      />
    </div>
  );
}
