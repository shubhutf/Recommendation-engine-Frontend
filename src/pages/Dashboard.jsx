import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Box, Button, Typography, Stack, Chip, CircularProgress } from "@mui/material";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import StatCard from "../components/StatCard.jsx";
import ShelfDemo from "../components/ShelfDemo.jsx";
import { getAllProducts, getAnalyticsSummary } from "../api/client.js";
import { tokens } from "../theme/theme.js";

export default function Dashboard() {
  const [products, setProducts] = useState([]);
  const [topRecommended, setTopRecommended] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
      const [productList, summary] = await Promise.all([
        getAllProducts(),
        getAnalyticsSummary(),
      ]);
      setProducts(productList);
      setTopRecommended(
        summary.topRecommendedProducts.filter((r) => r.productName).slice(0, 5)
      );
      } catch (err) { setError(err.response?.data?.message || "Unable to load dashboard"); }
      finally { setLoading(false); }
    })();
  }, []);

  const total = products.length;
  const available = products.filter((p) => p.availableQuantity > 0).length;
  const outOfStock = total - available;

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
        <CircularProgress sx={{ color: tokens.limeDeep }} />
      </Box>
    );
  }
  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <Box>
      <Box sx={{ bgcolor: tokens.ink, color: tokens.paper, borderRadius: 1.25, p: { xs: 3, md: 5 }, mb: 4 }}>
        <Typography variant="h3" component="h1" sx={{ maxWidth: 620, fontSize: { xs: 30, md: 42 } }}>Out of stock? Here’s what to buy instead.</Typography>
        <Typography sx={{ mt: 2, mb: 3, maxWidth: 560, color: "#C9D2CB" }}>
          Restock ranks in-stock alternatives using what each shopper has bought before. The ranking model learned from real grocery purchases.
        </Typography>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <Button component={Link} to="/recommendations" variant="contained" sx={{ bgcolor: tokens.lime, color: tokens.ink, "&:hover": { bgcolor: tokens.limeDeep } }}>Find a substitute</Button>
          <Button component={Link} to="/ml-insights" sx={{ color: tokens.lime }}>See how well it works</Button>
        </Stack>
      </Box>

      <ShelfDemo products={products} />

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 4 }}>
        <StatCard label="Total Products" value={total} icon={Inventory2OutlinedIcon} />
        <StatCard
          label="Available"
          value={available}
          icon={CheckCircleOutlineIcon}
          accent="#DFF6C0"
        />
        <StatCard
          label="Out of Stock"
          value={outOfStock}
          icon={ErrorOutlineIcon}
          accent="#FFDCD1"
        />
      </Stack>

      <Typography variant="h6" sx={{ mb: 2 }}>
        Top Recommended Products
      </Typography>
      <Typography variant="caption" sx={{ color: tokens.slate, display: "block", mb: 2 }}>
        Based on real recommendation history — products that get suggested most often as
        substitutes.
      </Typography>

      {topRecommended.length === 0 ? (
        <Typography variant="body2" sx={{ color: tokens.slate }}>
          Nothing’s been suggested yet. Sell something out above to start this list.
        </Typography>
      ) : (
        <Stack spacing={1.5}>
          {topRecommended.map((item) => (
            <Box
              key={item.productId}
              sx={{
                bgcolor: tokens.card,
                border: `1px solid ${tokens.line}`,
                borderRadius: 1.25,
                px: 2.5,
                py: 1.75,
                display: "flex",
                alignItems: "center",
                gap: 2,
              }}
            >
              <AutoAwesomeOutlinedIcon sx={{ color: tokens.limeDeep }} />
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontWeight: 600 }}>{item.productName}</Typography>
                <Typography variant="caption" sx={{ color: tokens.slate }}>
                  {item.category} {item.brand ? `· ${item.brand}` : ""}{" "}
                  {item.price != null ? `· ₹${item.price}` : ""}
                </Typography>
              </Box>
              <Chip
                label={`${item.totalRecommendations} times`}
                size="small"
                sx={{ bgcolor: tokens.lime, color: tokens.ink, fontFamily: "JetBrains Mono" }}
              />
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}
