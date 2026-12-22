const REASONS = {
  anonymous: "Standard ranking, because you’re not signed in.",
  cold_start: "Standard ranking until we know a little about what you like.",
  no_in_stock_candidates: "Nothing similar is in stock right now.",
};
export function rankingNote(rec) {
  if (rec.engine === "ml") return `Ranked from your history by model ${rec.modelVersion}.`;
  return REASONS[rec.fallbackReason] || "The ranking model didn’t answer in time, so this uses the standard ranking.";
}
export function priceNote(source, product) {
  const gap = Math.round((product.price - source.price) * 100) / 100;
  if (!gap) return "Same price";
  return `₹${Math.abs(gap)} ${gap < 0 ? "cheaper" : "more"}`;
}
