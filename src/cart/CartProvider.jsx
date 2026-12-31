import { useEffect, useState } from "react";
import { Alert, Snackbar } from "@mui/material";
import { recordEvent } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.js";
import { CartContext } from "./CartContext.js";
import CartDrawer from "./CartDrawer.jsx";

const KEY = "restock-cart";
function saved() {
  try { const items = JSON.parse(sessionStorage.getItem(KEY)); return Array.isArray(items) ? items : []; }
  catch { return []; }
}
const limit = product => Math.max(1, Math.min(10, product.availableQuantity || 10));

export default function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState(saved);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(null);
  useEffect(() => { sessionStorage.setItem(KEY, JSON.stringify(items)); }, [items]);

  // `rec` is set when the product was added as a suggested substitute for `replaces`.
  async function add(product, { rec, replaces } = {}) {
    // An impression belongs to the account that saw it, so remember whose it was.
    const source = rec && user ? { impressionId: rec.impressionId, owner: user.email } : {};
    setItems(list => list.some(i => i.product.id === product.id)
      ? list.map(i => i.product.id === product.id ? { ...i, ...source, quantity: Math.min(limit(product), i.quantity + 1) } : i)
      : [...list, { product, quantity: 1, replaces: replaces ? { productName: replaces.productName, price: replaces.price } : null, ...source }]);
    setToast({ severity: "success", text: `${product.productName} added to your cart` });
    if (!source.impressionId) return;
    try { await recordEvent({ eventType: "CART", productId: product.id, impressionId: rec.impressionId }); }
    catch { setToast({ severity: "warning", text: "Added to your cart, but we couldn’t save it to your history." }); }
  }
  function setQuantity(id, quantity) {
    setItems(list => quantity < 1 ? list.filter(i => i.product.id !== id) : list.map(i => i.product.id === id ? { ...i, quantity: Math.min(limit(i.product), quantity) } : i));
  }
  // Demo checkout: no payment and no stock change. It records purchases of suggested substitutes.
  async function checkout() {
    const tracked = items.filter(i => i.impressionId && i.owner === user?.email);
    const results = await Promise.allSettled(tracked.map(i => recordEvent({ eventType: "PURCHASE", productId: i.product.id, impressionId: i.impressionId })));
    const failed = new Set(tracked.filter((_, n) => results[n].status === "rejected").map(i => i.product.id));
    setItems(list => list.filter(i => failed.has(i.product.id)));
    return { learned: tracked.length - failed.size, failed: failed.size };
  }
  const value = { items, count: items.reduce((sum, i) => sum + i.quantity, 0), has: id => items.some(i => i.product.id === id), add, setQuantity, checkout,
    maximum: limit, clear: () => setItems([]), openCart: () => setOpen(true) };
  return <CartContext.Provider value={value}>
    {children}
    <CartDrawer open={open} onClose={() => setOpen(false)} />
    <Snackbar key={toast?.text} open={Boolean(toast)} autoHideDuration={3500} onClose={(_, reason) => { if (reason !== "clickaway") setToast(null); }} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
      {toast ? <Alert severity={toast.severity} variant="filled" sx={{ bgcolor: "#12201A", color: "#F6F7F3" }} onClose={() => setToast(null)}>{toast.text}</Alert> : undefined}
    </Snackbar>
  </CartContext.Provider>;
}
