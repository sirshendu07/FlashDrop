const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrPreciseFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(paise) {
  const num = Number(paise);
  if (!Number.isFinite(num)) return "₹0";
  const rupees = num / 100;
  return Number.isInteger(rupees)
    ? inrFormatter.format(rupees)
    : inrPreciseFormatter.format(rupees);
}

export function rupeesToPaise(rupees) {
  const num = Number(rupees);
  if (!Number.isFinite(num)) return NaN;
  return Math.round(num * 100);
}

export function paiseToRupees(paise) {
  const num = Number(paise);
  if (!Number.isFinite(num)) return "";
  return String(num / 100);
}

export function calcDiscountPct(mrpPaise, pricePaise) {
  if (!mrpPaise || mrpPaise <= pricePaise) return 0;
  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100);
}
