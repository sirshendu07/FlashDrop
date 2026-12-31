import { useEffect, useState } from "react";
import { UploadCloud } from "lucide-react";
import Modal from "../common/Modal";
import Input from "../common/Input";
import Button from "../common/Button";
import { CATEGORIES, CATEGORY_LABELS } from "../../utils/constants";
import { paiseToRupees, rupeesToPaise } from "../../utils/currency";
import toast from "react-hot-toast";

const EMPTY_FORM = {
  name: "",
  description: "",
  category: "electronics",
  subCategory: "",
  brand: "",
  tags: "",
  mrpRupees: "",
  priceRupees: "",
  stock: "",
};

export default function ProductFormModal({ open, onClose, product, onSubmit, loading }) {
  const isEdit = Boolean(product);
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (product) {
      setForm({
        name: product.name || "",
        description: product.description || "",
        category: product.category || "electronics",
        subCategory: product.subCategory || "",
        brand: product.brand || "",
        tags: Array.isArray(product.tags) ? product.tags.join(", ") : "",
        mrpRupees: paiseToRupees(product.mrpPaise),
        priceRupees: paiseToRupees(product.pricePaise),
        stock: String(product.stock ?? 0),
      });
      setPreview(product.imageUrl || "");
    } else {
      setForm(EMPTY_FORM);
      setPreview("");
    }
    setFile(null);
  }, [open, product]);

  const handleFile = (picked) => {
    if (!picked) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(picked.type)) {
      toast.error("Only JPG, PNG, or WEBP images are allowed");
      return;
    }
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const mrpPaise = rupeesToPaise(form.mrpRupees);
    const pricePaise = rupeesToPaise(form.priceRupees || form.mrpRupees);
    const stock = Number(form.stock);

    if (!Number.isInteger(mrpPaise) || mrpPaise < 100) {
      return toast.error("MRP must be at least ₹1");
    }
    if (!Number.isInteger(pricePaise) || pricePaise < 100 || pricePaise > mrpPaise) {
      return toast.error("Selling price must be between ₹1 and MRP");
    }
    if (!Number.isInteger(stock) || stock < 0) {
      return toast.error("Stock must be an integer >= 0");
    }
    if (!isEdit && !file) {
      return toast.error("Product image is required");
    }

    const fd = new FormData();
    fd.append("name", form.name.trim());
    fd.append("description", form.description.trim());
    fd.append("category", form.category);
    fd.append("subCategory", form.subCategory.trim());
    fd.append("brand", form.brand.trim());
    fd.append("tags", form.tags);
    fd.append("mrpPaise", String(mrpPaise));
    fd.append("pricePaise", String(pricePaise));
    fd.append("stock", String(stock));
    if (file) fd.append("image", file);

    onSubmit(fd, product?._id);
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit Product" : "Create Product"}
      subtitle="Enter prices in ₹ — they convert automatically to integer paise."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`relative flex items-center gap-4 rounded-xl border border-dashed p-4 transition-colors ${
            dragging ? "border-orange-500 bg-orange-500/10" : "border-white/15 bg-zinc-900/50"
          }`}
        >
          {preview ? (
            <img src={preview} alt="Preview" className="h-20 w-20 rounded-lg object-cover bg-zinc-800 shrink-0" />
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-zinc-500 border border-white/10">
              <UploadCloud className="h-6 w-6" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-zinc-200">
              {file ? file.name : "Drag & drop image or browse"}
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">JPG, PNG, or WEBP • Max 5 MB</p>
            <label className="mt-2 inline-block cursor-pointer rounded-lg border border-white/10 bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-700">
              Choose file
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input label="Product Name" required value={form.name} onChange={set("name")} />
          <Input label="Brand" required value={form.brand} onChange={set("brand")} />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-300">Category</label>
            <select
              value={form.category}
              onChange={set("category")}
              className="w-full rounded-xl bg-[#0C0C0E] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-orange-500/70"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
              ))}
            </select>
          </div>
          <Input label="Sub-category" required placeholder="e.g. headphones" value={form.subCategory} onChange={set("subCategory")} />
          <Input label="MRP (₹)" type="number" step="0.01" min="1" required value={form.mrpRupees} onChange={set("mrpRupees")} className="font-mono tabular-nums" />
          <Input label="Selling Price (₹)" type="number" step="0.01" min="1" required value={form.priceRupees} onChange={set("priceRupees")} className="font-mono tabular-nums" />
          <Input label="Stock" type="number" min="0" required value={form.stock} onChange={set("stock")} className="font-mono tabular-nums" />
          <Input label="Tags (comma-separated)" placeholder="wireless, audio, pro" value={form.tags} onChange={set("tags")} />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">Description</label>
          <textarea
            rows={3}
            required
            value={form.description}
            onChange={set("description")}
            className="w-full rounded-xl bg-[#0C0C0E] border border-white/10 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-orange-500/70 resize-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button type="submit" loading={loading}>
            {isEdit ? "Save Changes" : "Create Product"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
