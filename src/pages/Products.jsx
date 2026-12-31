import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack,
  CircularProgress,
  IconButton,
  Autocomplete,
  Alert,
  MenuItem,
  FormControlLabel,
  Switch,
} from "@mui/material";
import AddIcon from "@mui/icons-material/AddOutlined";
import { useAuth } from "../auth/AuthContext.js";
import { useCart } from "../cart/CartContext.js";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  getBrands,
  createInventory,
} from "../api/client.js";
import ProductImage from "../components/ProductImage.jsx";
import { tokens } from "../theme/theme.js";

const SORTS = {
  name: ["Name", (a, b) => a.productName.localeCompare(b.productName)],
  cheap: ["Price: low to high", (a, b) => a.price - b.price],
  costly: ["Price: high to low", (a, b) => b.price - a.price],
  rating: ["Best rated", (a, b) => b.rating - a.rating],
};

const EMPTY_FORM = {
  productName: "",
  category: "",
  brand: "",
  price: "",
  rating: "",
  imageUrl: "",
  initialQuantity: "",
};

export default function Products() {
  const { user } = useAuth();
  const { add } = useCart();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [soldOutOnly, setSoldOutOnly] = useState(false);
  const [sort, setSort] = useState("name");
  const isAdmin = user?.role === "admin";
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [p, c, b] = await Promise.all([getAllProducts(), getCategories(), getBrands()]);
      setProducts(p); setCategories(c); setBrands(b); setError("");
    } catch (err) { setError(err.response?.data?.message || "Unable to load catalog"); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    Promise.resolve().then(load);
  }, []);

  function openAddDialog() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  }

  function openEditDialog(product) {
    setEditingId(product.id);
    setForm({
      productName: product.productName,
      category: product.category,
      brand: product.brand,
      price: String(product.price),
      rating: String(product.rating),
      imageUrl: product.imageUrl,
      initialQuantity: "",
    });
    setOpen(true);
  }

  async function handleSave() {
    try {
    const { initialQuantity, ...productFields } = form;
    const payload = { ...productFields, price: Number(form.price), rating: Number(form.rating) };

    if (editingId) {
      await updateProduct(editingId, payload);
    } else {
      const newProduct = await createProduct(payload);
      await createInventory({
        productId: newProduct.id,
        availableQuantity: Number(initialQuantity) || 0,
      });
    }
    setOpen(false);
    setForm(EMPTY_FORM);
    setEditingId(null);
    load();
    } catch (err) { setError(err.response?.data?.message || "Unable to save product"); }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this product?")) return;
    try { await deleteProduct(id); load(); }
    catch (err) { setError(err.response?.data?.message || "Unable to delete product"); }
  }

  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = products.filter((p) => (!category || p.category === category) && (!soldOutOnly || p.availableQuantity <= 0)
    && words.every((w) => `${p.productName} ${p.brand} ${p.category}`.toLowerCase().includes(w))).sort(SORTS[sort][1]);
  function clearFilters() { setSearch(""); setCategory(""); setSoldOutOnly(false); }

  return (
    <Box>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Stack direction="row" sx={{ mb: 3, justifyContent: "space-between", alignItems: "center" }}>
        <Typography variant="body2" sx={{ color: tokens.slate }}>
          {isAdmin ? "Type a new category or brand on any product to create it." : loading ? "" : `${shown.length} of ${products.length} products`}
        </Typography>
        {isAdmin && <Button variant="contained" startIcon={<AddIcon />} onClick={openAddDialog}>
          Add product
        </Button>}
      </Stack>

      {!loading && <Box sx={{ mb: 3 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" }, mb: 2 }}>
          <TextField size="small" type="search" label="Search name or brand" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ flex: 1, maxWidth: { sm: 360 } }} />
          <TextField select size="small" label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} sx={{ minWidth: 190 }}>
            {Object.entries(SORTS).map(([key, [label]]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
          </TextField>
          <FormControlLabel control={<Switch checked={soldOutOnly} onChange={(e) => setSoldOutOnly(e.target.checked)} />} label="Out of stock only" />
        </Stack>
        <Stack direction="row" role="group" aria-label="Category" sx={{ gap: 1, flexWrap: "wrap" }}>
          {["", ...categories].map((c) => <Chip key={c} label={c || "All"} aria-pressed={category === c} onClick={() => setCategory(c)} variant={category === c ? "filled" : "outlined"}
            sx={category === c ? { bgcolor: tokens.ink, color: tokens.lime, "&&:hover": { bgcolor: tokens.inkSoft } } : undefined} />)}
        </Stack>
      </Box>}
      {!loading && products.length > 0 && !shown.length && <Box sx={{ py: 4 }}><Typography sx={{ mb: 1 }}>No products match those filters.</Typography><Button variant="outlined" onClick={clearFilters}>Clear filters</Button></Box>}

      {loading ? (
        <CircularProgress sx={{ color: tokens.limeDeep }} />
      ) : (
        <Grid container spacing={2.5}>
          {shown.map((p) => (
            <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={p.id}>
              <Card sx={{ border: `1px solid ${tokens.line}`, borderRadius: 1.25, boxShadow: "none", height: "100%", position: "relative", transition: "transform 150ms ease", "&:hover": { transform: "translateY(-4px)" } }}>
                {isAdmin && <Stack
                  direction="row"
                  spacing={0.5}
                  sx={{ position: "absolute", top: 8, right: 8, zIndex: 1, bgcolor: "rgba(255,255,255,0.9)", borderRadius: 2 }}
                >
                  <IconButton size="small" onClick={() => openEditDialog(p)}>
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={() => handleDelete(p.id)}>
                    <DeleteOutlinedIcon fontSize="small" sx={{ color: tokens.coral }} />
                  </IconButton>
                </Stack>}

                <ProductImage product={p} height={140} />
                <CardContent>
                  <Chip label={p.category} size="small" sx={{ bgcolor: tokens.paper, mb: 1, fontSize: 11 }} />
                  <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>{p.productName}</Typography>
                  <Typography variant="caption" sx={{ color: tokens.slate }}>{p.brand}</Typography>
                  <Stack direction="row" sx={{ mt: 1.5, justifyContent: "space-between" }}>
                    <Typography className="mono" sx={{ fontWeight: 700 }}>₹{p.price}</Typography>
                    <Typography variant="body2">{p.rating}★</Typography>
                  </Stack>
                  <Chip
                    label={p.availableQuantity > 0 ? "In stock" : "Out of stock"}
                    size="small"
                    sx={{ mt: 1.5, bgcolor: p.availableQuantity > 0 ? "#DFF6C0" : "#FFDCD1", color: tokens.ink }}
                  />
                  <Box sx={{ mt: 1.5 }}>
                    {p.availableQuantity > 0
                      ? <Button size="small" variant="outlined" aria-label={`Add ${p.productName} to cart`} onClick={() => add(p)}>Add to cart</Button>
                      : <Button size="small" variant="contained" component={Link} to={`/recommendations?product=${p.id}`} aria-label={`Find a substitute for ${p.productName}`}>Find a substitute</Button>}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>{editingId ? "Edit product" : "Add product"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Product name"
              value={form.productName}
              onChange={(e) => setForm({ ...form, productName: e.target.value })}
              fullWidth
            />
            <Autocomplete
              freeSolo
              options={categories}
              value={form.category}
              onInputChange={(_, val) => setForm({ ...form, category: val })}
              renderInput={(params) => <TextField {...params} label="Category" fullWidth />}
            />
            <Autocomplete
              freeSolo
              options={brands}
              value={form.brand}
              onInputChange={(_, val) => setForm({ ...form, brand: val })}
              renderInput={(params) => <TextField {...params} label="Brand" fullWidth />}
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label="Price (₹)"
                type="number"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                fullWidth
              />
              <TextField
                label="Rating"
                type="number"
                inputProps={{ step: 0.1, min: 0, max: 5 }}
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: e.target.value })}
                fullWidth
              />
            </Stack>
            <TextField
              label="Image URL"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              fullWidth
            />
            {!editingId && (
              <TextField
                label="Initial stock quantity"
                type="number"
                value={form.initialQuantity}
                onChange={(e) => setForm({ ...form, initialQuantity: e.target.value })}
                fullWidth
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={!form.productName || !form.category}>
            {editingId ? "Save changes" : "Save product"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
