import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Alert, Autocomplete, Box, Button, Card, CardContent, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Grid, LinearProgress, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { getAllProducts, getRecommendations, recordEvent } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.js";
import { useCart } from "../cart/CartContext.js";
import { priceNote, rankingNote } from "../utils/ranking.js";
import ProductImage from "../components/ProductImage.jsx";
import { tokens } from "../theme/theme.js";

// Bold marks the best value in each row: lowest price, highest rating.
function CompareTable({ source, rows, has, onAdd }) {
  const options = rows.map(r => r.product);
  const cheapest = Math.min(...options.map(p => p.price)), top = Math.max(...options.map(p => p.rating));
  const lines = [
    ["Price", p => `₹${p.price}`, p => p.price === cheapest],
    ["Difference", p => p === source ? "–" : priceNote(source, p), () => false],
    ["Rating", p => `${p.rating}★`, p => p.rating === top],
    ["Brand", p => p.brand, () => false],
  ];
  return <Box sx={{ overflowX: "auto", bgcolor: tokens.card, border: `1px solid ${tokens.line}`, borderRadius: 1.25 }}>
    <Table sx={{ minWidth: 640 }}>
      <TableHead><TableRow><TableCell /><TableCell>{source.productName}<Typography variant="body2" color="text.secondary">{source.availableQuantity > 0 ? "The original" : "Out of stock"}</Typography></TableCell>
        {rows.map(r => <TableCell key={r.impressionId} sx={{ bgcolor: r.position === 1 ? "#EEFBD3" : undefined }}>{r.product.productName}<Typography variant="body2" color="text.secondary">{r.position === 1 ? "Best match" : `Option ${r.position}`}</Typography></TableCell>)}</TableRow></TableHead>
      <TableBody>
        {lines.map(([label, text, best]) => <TableRow key={label}><TableCell component="th" scope="row">{label}</TableCell><TableCell>{text(source)}</TableCell>
          {rows.map(r => <TableCell key={r.impressionId} sx={{ fontWeight: best(r.product) ? 700 : 400, bgcolor: r.position === 1 ? "#EEFBD3" : undefined }}>{text(r.product)}</TableCell>)}</TableRow>)}
        <TableRow sx={{ "& td, & th": { borderBottom: 0 } }}><TableCell /><TableCell />{rows.map(r => <TableCell key={r.impressionId} sx={{ bgcolor: r.position === 1 ? "#EEFBD3" : undefined }}><Button size="small" variant="contained" disabled={!r.stock || has(r.product.id)} aria-label={`Add ${r.product.productName} to cart`} onClick={() => onAdd(r)}>{has(r.product.id) ? "Added" : "Add to cart"}</Button></TableCell>)}</TableRow>
      </TableBody>
    </Table>
  </Box>;
}

export default function Recommendations() {
  const { user } = useAuth();
  const { add, has } = useCart();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState("cards");
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [results, setResults] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [feedback, setFeedback] = useState({});
  const sequence = useRef(0);

  // Opens the product named in the address, for links from other pages.
  const openLinked = useEffectEvent(list => { const linked = list.find(p => p.id === params.get("product")); if (linked) choose(linked); });
  useEffect(() => {
    let active = true;
    getAllProducts().then(list => {
      if (!active) return;
      setProducts(list);
      openLinked(list);
    })
      .catch(() => { if (active) setError("The catalog didn’t load. The free server may be waking up, so try again in a minute."); });
    return () => { active = false; };
  }, []);

  async function choose(product) {
    const current = ++sequence.current;
    setSelected(product); setResults([]); setError(""); setFeedback({}); setLoading(Boolean(product));
    setParams(product ? { product: product.id } : {}, { replace: true });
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
      <Typography variant="body2" color="text.secondary">{rankingNote(results[0])}</Typography>
      <ToggleButtonGroup exclusive size="small" value={view} onChange={(_, next) => next && setView(next)} aria-label="View" sx={{ ml: { sm: "auto" } }}>
        <ToggleButton value="cards" sx={{ textTransform: "none" }}>Cards</ToggleButton><ToggleButton value="compare" sx={{ textTransform: "none" }}>Compare</ToggleButton>
      </ToggleButtonGroup>
    </Stack>}
    {loading ? <CircularProgress aria-label="Loading substitutes" /> : view === "compare" && results.length > 0 ? <CompareTable source={selected} rows={results} has={has} onAdd={rec => add(rec.product, { rec, replaces: selected })} /> : <Grid container spacing={2.5}>
      {results.map(rec => <Grid size={{ xs: 12, md: 6, lg: 4 }} key={rec.impressionId}>
        <Card sx={{ border: rec.position === 1 ? `2px solid ${tokens.limeDeep}` : `1px solid ${tokens.line}`, borderRadius: 1.25, boxShadow: "none", height: "100%", display: "flex", flexDirection: "column", animation: "rise 280ms ease-out backwards", animationDelay: `${(rec.position - 1) * 70}ms`, transition: "transform 150ms ease", "&:hover": { transform: "translateY(-4px)" } }}>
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
              <Button variant="contained" disabled={!rec.stock || has(rec.product.id)} onClick={() => add(rec.product, { rec, replaces: selected })}>{has(rec.product.id) ? "Added" : "Add to cart"}</Button>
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
