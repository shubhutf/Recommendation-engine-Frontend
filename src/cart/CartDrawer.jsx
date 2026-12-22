import { useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Box, Button, Divider, Drawer, IconButton, Stack, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/AddOutlined";
import RemoveIcon from "@mui/icons-material/RemoveOutlined";
import CloseIcon from "@mui/icons-material/CloseOutlined";
import ProductImage from "../components/ProductImage.jsx";
import { useAuth } from "../auth/AuthContext.js";
import { useCart } from "./CartContext.js";
import { tokens } from "../theme/theme.js";

const rupees = value => `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function CartDrawer({ open, onClose }) {
  const { user } = useAuth();
  const { items, setQuantity, checkout, maximum } = useCart();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const total = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const swapped = items.filter(i => i.replaces);
  const saving = swapped.reduce((sum, i) => sum + (i.replaces.price - i.product.price) * i.quantity, 0);
  function close() { setDone(null); onClose(); }
  async function order() { setBusy(true); setDone(await checkout()); setBusy(false); }

  return <Drawer anchor="right" open={open} onClose={close} slotProps={{ paper: { sx: { width: { xs: "100%", sm: 400 }, borderRadius: 0, bgcolor: tokens.card }, "aria-label": "Cart" } }}>
    <Stack direction="row" sx={{ px: 3, py: 2, alignItems: "center", justifyContent: "space-between" }}>
      <Typography variant="h6" component="h2">Your cart</Typography>
      <IconButton aria-label="Close cart" onClick={close}><CloseIcon /></IconButton>
    </Stack>
    <Divider />
    <Box sx={{ flex: 1, overflowY: "auto", px: 3, py: 2 }}>
      {done && <Alert severity={done.failed ? "warning" : "success"} sx={{ mb: 2 }}>
        {done.failed ? `${done.failed} item${done.failed > 1 ? "s" : ""} couldn’t be ordered. Please try again.`
          : done.learned ? `Demo order placed. ${done.learned} substitute${done.learned > 1 ? "s" : ""} you bought will shape your next suggestions.` : "Demo order placed."}
      </Alert>}
      {!items.length && !done && <Box sx={{ py: 6, textAlign: "center" }}>
        <Typography sx={{ mb: 2 }}>Your cart is empty.</Typography>
        <Button component={Link} to="/recommendations" variant="contained" onClick={close}>Find a substitute</Button>
      </Box>}
      <Stack divider={<Divider />} spacing={2}>
        {items.map(({ product, quantity, replaces }) => <Stack key={product.id} direction="row" spacing={2} sx={{ alignItems: "flex-start" }}>
          <Box sx={{ width: 64, flexShrink: 0, borderRadius: 1, overflow: "hidden" }}><ProductImage product={product} height={64} /></Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>{product.productName}</Typography>
            {replaces && <Typography variant="body2" color="text.secondary">Instead of {replaces.productName}</Typography>}
            <Stack direction="row" sx={{ mt: 1, alignItems: "center", gap: 0.5 }}>
              <IconButton size="small" aria-label={quantity === 1 ? `Remove ${product.productName}` : `One fewer ${product.productName}`} onClick={() => setQuantity(product.id, quantity - 1)}><RemoveIcon fontSize="small" /></IconButton>
              <Typography aria-label={`Quantity ${quantity}`} sx={{ minWidth: 24, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{quantity}</Typography>
              <IconButton size="small" aria-label={`One more ${product.productName}`} disabled={quantity >= maximum(product)} onClick={() => setQuantity(product.id, quantity + 1)}><AddIcon fontSize="small" /></IconButton>
            </Stack>
          </Box>
          <Typography sx={{ fontVariantNumeric: "tabular-nums" }}>{rupees(product.price * quantity)}</Typography>
        </Stack>)}
      </Stack>
    </Box>
    {items.length > 0 && <Box sx={{ px: 3, py: 2.5, borderTop: `1px solid ${tokens.line}` }}>
      <Stack direction="row" sx={{ justifyContent: "space-between" }}><Typography variant="h6">Total</Typography><Typography variant="h6" sx={{ fontVariantNumeric: "tabular-nums" }}>{rupees(total)}</Typography></Stack>
      {swapped.length > 0 && Math.abs(saving) >= 0.01 && <Typography variant="body2" color="text.secondary">Your substitutes cost {rupees(Math.abs(saving))} {saving > 0 ? "less" : "more"} than the originals.</Typography>}
      <Button fullWidth size="large" variant="contained" disabled={busy} onClick={order} sx={{ mt: 2 }}>{busy ? "Placing order…" : "Place demo order"}</Button>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{user ? "This is a demo, so there’s no payment or delivery." : "This is a demo, so there’s no payment or delivery. Sign in to get suggestions based on what you buy."}</Typography>
    </Box>}
  </Drawer>;
}
