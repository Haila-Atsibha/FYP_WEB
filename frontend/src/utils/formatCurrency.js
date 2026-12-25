/**
 * Consistent currency formatting helper for QuickServe (default: ETB).
 */
export function formatCurrency(value, options = {}) {
  const { currency = "ETB", showDecimals = false } = options;
  const numeric = typeof value === "number" ? value : parseFloat(String(value ?? "0").replace(/,/g, ""));
  if (Number.isNaN(numeric)) return `0 ${currency}`;

  const formatted = numeric.toLocaleString("en-US", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 2,
  });

  return `${formatted} ${currency}`;
}
