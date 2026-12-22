import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Box, Button, ButtonBase, Chip, CircularProgress, Stack, Typography } from "@mui/material";
import { getRecommendations } from "../api/client.js";
import { useCart } from "../cart/CartContext.js";
import ProductImage from "./ProductImage.jsx";
import { priceNote, rankingNote } from "../utils/ranking.js";
import { tokens } from "../theme/theme.js";

// Try-it demo: tapping a product pretends it sold out. The suggestions come from the live API.
export default function ShelfDemo({ products }) {
  const { add, has } = useCart();
  const categories = [...new Set(products.map(p => p.category))].filter(c => products.filter(p => p.category === c && p.availableQuantity > 0).length >= 4);
  const [category, setCategory] = useState(categories.includes("Coffee") ? "Coffee" : categories[0]);
  const [sold, setSold] = useState(null);
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState("idle");
  const sequence = useRef(0);
  if (!categories.length) return null;
  const shelf = products.filter(p => p.category === category && p.availableQuantity > 0).slice(0, 5);

  function reset(next) { sequence.current++; setCategory(next); setSold(null); setRows([]); setStatus("idle"); }
  async function sellOut(product) {
    if (sold?.id === product.id) return reset(category);
    const current = ++sequence.current;
    setSold(product); setStatus("loading");
    try {
      const result = await getRecommendations(product.id);
      if (current === sequence.current) { setRows(result.rows); setStatus("ready"); }
    } catch { if (current === sequence.current) setStatus("error"); }
  }

  return <Box sx={{ bgcolor: tokens.card, border: `1px solid ${tokens.line}`, borderRadius: 1.25, p: { xs: 2.5, md: 4 }, mb: 4 }}>
    <Typography variant="h5" component="h2">Try it: sell something out</Typography>
    <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>Tap a product to empty its spot on the shelf and see what we’d offer instead.</Typography>
    <Stack direction="row" role="group" aria-label="Shelf" sx={{ gap: 1, flexWrap: "wrap", mb: 2.5 }}>
      {categories.map(c => <Chip key={c} label={c} onClick={() => reset(c)} aria-pressed={c === category} variant={c === category ? "filled" : "outlined"} sx={c === category ? { bgcolor: tokens.ink, color: tokens.lime, "&&:hover": { bgcolor: tokens.inkSoft } } : undefined} />)}
    </Stack>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(5, 132px)", md: "repeat(5, 1fr)" }, gap: 1.5, overflowX: "auto", pb: 1, borderBottom: `6px solid ${tokens.line}` }}>
      {shelf.map(p => { const gone = sold?.id === p.id; return <ButtonBase key={p.id} onClick={() => sellOut(p)} aria-pressed={gone} aria-label={`${gone ? "Restock" : "Sell out"} ${p.productName}`}
        sx={{ display: "block", textAlign: "left", borderRadius: 1, p: 1, position: "relative", transition: "background-color 150ms ease, transform 150ms ease", "&:hover": { bgcolor: tokens.paper, transform: "translateY(-3px)" }, "&:focus-visible": { outline: `3px solid ${tokens.limeDeep}`, outlineOffset: -3 } }}>
        <Box sx={{ borderRadius: 1, overflow: "hidden", opacity: gone ? 0.2 : 1, filter: gone ? "grayscale(1)" : "none", transition: "opacity 200ms ease" }}><ProductImage product={p} height={96} /></Box>
        {gone && <Typography aria-hidden sx={{ position: "absolute", top: 44, left: 0, right: 0, textAlign: "center", fontWeight: 700, color: "#B3341A", animation: "rise 200ms ease-out" }}>Sold out</Typography>}
        <Typography variant="body2" sx={{ mt: 1, fontWeight: 600, lineHeight: 1.3 }}>{p.productName}</Typography>
        <Typography variant="body2" color="text.secondary">₹{p.price}</Typography>
      </ButtonBase>; })}
    </Box>
    <Box aria-live="polite" sx={{ mt: 3 }}>
      {status === "idle" && <Typography color="text.secondary">Nothing’s sold out yet.</Typography>}
      {status === "loading" && <CircularProgress size={28} aria-label="Finding substitutes" />}
      {status === "error" && <Alert severity="error" action={<Button size="small" onClick={() => { const again = sold; setSold(null); sellOut(again); }}>Try again</Button>}>Substitutes didn’t load. The free server may be waking up.</Alert>}
      {status === "ready" && !rows.length && <Typography>There’s nothing similar in stock.</Typography>}
      {status === "ready" && rows.length > 0 && <>
        <Typography sx={{ mb: 1.5 }}><b>{sold.productName}</b> is gone. Offer these instead:</Typography>
        <Box key={sold.id} sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 1.5 }}>
          {rows.map((rec, n) => <Stack key={rec.impressionId} direction="row" sx={{ gap: 1.5, p: 1.5, borderRadius: 1, bgcolor: n ? tokens.paper : "#EEFBD3", alignItems: "center", animation: "rise 280ms ease-out backwards", animationDelay: `${n * 70}ms` }}>
            <Typography variant="h5" component="span" aria-label={`Choice ${n + 1}`} sx={{ width: 24, textAlign: "center" }}>{n + 1}</Typography>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>{rec.product.productName}</Typography>
              <Typography variant="body2" color="text.secondary">{priceNote(sold, rec.product)} · {rec.product.rating}★</Typography>
            </Box>
            <Button size="small" variant="contained" disabled={has(rec.product.id) || !rec.stock} aria-label={`Add ${rec.product.productName} to cart`} onClick={() => add(rec.product, { rec, replaces: sold })}>{has(rec.product.id) ? "Added" : "Add"}</Button>
          </Stack>)}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>{rankingNote(rows[0])} <Link to={`/recommendations?product=${sold.id}`}>Compare them in detail</Link></Typography>
      </>}
    </Box>
  </Box>;
}
