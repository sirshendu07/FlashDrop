export const CATEGORIES = [
  "electronics",
  "fashion",
  "home",
  "beauty",
  "books",
  "sports",
  "groceries",
];

export const CATEGORY_LABELS = {
  electronics: "Electronics",
  fashion: "Fashion",
  home: "Home",
  beauty: "Beauty",
  books: "Books",
  sports: "Sports",
  groceries: "Groceries",
};

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

export const ORDER_STATUS_STYLES = {
  PENDING: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  PAID: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  CANCELLED: "bg-rose-500/15 text-rose-400 border-rose-500/30",
};

export const MAX_CART_QTY = 10;
export const OTP_RESEND_COOLDOWN_SEC = 60;
