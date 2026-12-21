import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Autocomplete, Box, Button, Card, CardContent, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Grid, LinearProgress, Stack, TextField, Typography } from "@mui/material";
import { getAllProducts, getRecommendations, recordEvent } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.js";
import ProductImage from "../components/ProductImage.jsx";
import { tokens } from "../theme/theme.js";

const REASONS = {
  anonymous: "Standard ranking, because you’re not signed in.",
  cold_start: "Standard ranking until we know a little about what you like.",
  no_in_stock_candidates: "Nothing similar is in stock right now.",
};

function priceNote(source, product) {
  const gap = Math.round((product.price - source.price) * 100) / 100;
  if (!gap) return "Same price";
  return `₹${Math.abs(gap)} ${gap < 0 ? "cheaper" : "more"}`;
}

export default function Recommendations() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [results, setResults] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [feedback, setFeedback] = useState({});
  const [carted, setCarted] = useState({});
  const sequence = useRef(0);

  useEffect(() => {
    let active = true;
    getAllProducts().then(list => { if (active) setProducts(list); })
      .catch(() => { if (active) setError("The catalog didn’t load. The free server may be waking up, so try again in a minute."); });
    return () => { active = false; };
  }, []);

  async function choose(product) {
    const current = ++sequence.current;
    setSelected(product); setResults([]); setError(""); setFeedback({}); setCarted({}); setLoading(Boolean(product));
    if (!product) return;
    if (user) recordEvent({ eventType: "VIEW", productId: product.id }).catch(() => {});
    try {
      const { rows, personalization } = await getRecommendations(product.id);
      if (current === sequence.current) { setResults(rows); setProgress(personalization); }
    } catch (err) { if (current === sequence.current) setError(err.response?.data?.message || "Substitutes didn’t load. Please try again."); }
    finally { if (current === sequence.current) setLoading(false); }
  }

  async function track(rec, eventType, value) {
    if (!user) return false;
    try {
      await recordEvent({ eventType, productId: rec.product.id, impressionId: rec.impressionId, ...(value ? { feedback: value } : {}) });
      return true;
    } catch (err) { setError(err.response?.data?.message || "That wasn’t saved. Please try again."); return false; }
  }
  function open(rec) { setDetail(rec.product); track(rec, "CLICK"); }
  async function addToCart(rec) { if (await track(rec, "CART")) setCarted(previous => ({ ...previous, [rec.impressionId]: true })); }
  async function rate(rec, value) { if (await track(rec, "FEEDBACK", value)) setFeedback(previous => ({ ...previous, [rec.impressionId]: value })); }

  const outOfStock = products.filter(p => p.availableQuantity <= 0).slice(0, 6);
  const personalised = results[0]?.engine === "ml";
  const learning = user && progress && progress.interacted < progress.needed;

  return <Box>
    <Typography variant="h4" component="h1">What’s out of stock?</Typography>
    <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>Pick a product to see the three best alternatives.</Typography>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
    <Autocomplete options={products} value={selected} getOptionLabel={p => `${p.productName} — ₹${p.price}`} groupBy={p => p.category} isOptionEqualToValue={(a, b) => a.id === b.id}
      onChange={(_, product) => choose(product)} sx={{ maxWidth: 520, mb: 2 }} renderInput={params => <TextField {...params} label="Search products" />} />
    {outOfStock.length > 0 && <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1, mb: 4, alignItems: "center" }}>
      <Typography variant="body2" color="text.secondary">Out of stock now:</Typography>
      {outOfStock.map(p => <Chip key={p.id} label={p.productName} onClick={() => choose(p)} variant={selected?.id === p.id ? "filled" : "outlined"} />)}
    </Stack>}
    {!user && <Alert severity="info" sx={{ mb: 3 }}><Link to="/login">Sign in</Link> to get substitutes based on what you like.</Alert>}
    {learning && <Box sx={{ mb: 3, maxWidth: 520 }}>
      <Typography variant="body2" sx={{ mb: 1 }}>Learning your taste: {progress.interacted} of {progress.needed} products. Open or add substitutes you like.</Typography>
      <LinearProgress aria-label="Personalisation progress" variant="determinate" value={progress.interacted / progress.needed * 100} sx={{ height: 8, borderRadius: 4 }} />
    </Box>}
    {selected && <Stack direction={{ xs: "column", sm: "row" }} sx={{ p: 2.5, mb: 3, borderRadius: 1.25, bgcolor: tokens.ink, color: tokens.paper, justifyContent: "space-between", gap: 1 }}>
      <Box><Typography variant="body2" sx={{ color: tokens.slateLight }}>Instead of</Typography><Typography variant="h6">{selected.productName}</Typography></Box>
      <Typography sx={{ alignSelf: { sm: "center" } }}>{selected.brand} · ₹{selected.price} · {selected.rating}★</Typography>
    </Stack>}
    {results.length > 0 && <Stack direction="row" sx={{ mb: 2, gap: 1.5, alignItems: "center", flexWrap: "wrap" }}>
      <Chip size="small" label={personalised ? "Personalised for you" : "Standard ranking"} sx={{ bgcolor: personalised ? tokens.lime : tokens.line }} />
      <Typography variant="body2" color="text.secondary">{personalised ? `Ranked from your history by model ${results[0].modelVersion}.` : REASONS[results[0].fallbackReason] || "The ranking model didn’t answer in time, so this uses the standard ranking."}</Typography>
    </Stack>}
    {loading ? <CircularProgress aria-label="Loading substitutes" /> : <Grid container spacing={2.5}>
      {results.map(rec => <Grid size={{ xs: 12, md: 6, lg: 4 }} key={rec.impressionId}>
        <Card sx={{ border: rec.position === 1 ? `2px solid ${tokens.limeDeep}` : `1px solid ${tokens.line}`, borderRadius: 1.25, boxShadow: "none", height: "100%", display: "flex", flexDirection: "column" }}>
          <ProductImage product={rec.product} height={120} />
          <CardContent sx={{ flex: 1, display: "flex", flexDirection: "column", gap: 1.25 }}>
            <Typography variant="body2" color="text.secondary">{rec.position === 1 ? "Best match" : `Option ${rec.position}`}</Typography>
            <Typography variant="h6" component="h2" sx={{ lineHeight: 1.25 }}>{rec.product.productName}</Typography>
            <Typography variant="body2">₹{rec.product.price} · {rec.product.rating}★ · {rec.product.brand}</Typography>
            <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>
              <Chip label={rec.stock ? "In stock" : "Out of stock"} size="small" sx={{ bgcolor: rec.stock ? "#DFF6C0" : "#FFDCD1" }} />
              <Chip label={priceNote(selected, rec.product)} size="small" variant="outlined" />
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{rec.explanation}</Typography>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" disabled={!user || !rec.stock || carted[rec.impressionId]} onClick={() => addToCart(rec)}>{carted[rec.impressionId] ? "Added" : "Add to cart"}</Button>
              <Button variant="outlined" onClick={() => open(rec)}>Details</Button>
            </Stack>
            {user && <Stack direction="row" sx={{ alignItems: "center", gap: 0.5 }}>
              <Typography variant="caption" color="text.secondary">Good substitute?</Typography>
              {[["helpful", "Yes"], ["not-helpful", "No"]].map(([value, label]) => <Button key={value} size="small" aria-pressed={feedback[rec.impressionId] === value} variant={feedback[rec.impressionId] === value ? "contained" : "text"} sx={{ minWidth: 44 }} onClick={() => rate(rec, value)}>{label}</Button>)}
            </Stack>}
          </CardContent>
        </Card>
      </Grid>)}
    </Grid>}
    {!loading && selected && !results.length && !error && <Typography>There’s nothing else in this category yet.</Typography>}
    <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} fullWidth maxWidth="sm"><DialogTitle>{detail?.productName}</DialogTitle><DialogContent>{detail && <ProductImage product={detail} height={160} />}<Typography sx={{ mt: 2 }}>{detail?.description || `${detail?.brand} · ${detail?.category}`}</Typography><Typography sx={{ mt: 1 }}>₹{detail?.price} · {detail?.rating}★</Typography></DialogContent><DialogActions><Button onClick={() => setDetail(null)}>Close</Button></DialogActions></Dialog>
  </Box>;
}
