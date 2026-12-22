import { useState } from "react";
import { Box } from "@mui/material";
import { tokens } from "../theme/theme.js";

const ICONS = { Dairy: "🥛", Detergent: "🧼", "Ice Cream": "🍨", Coffee: "☕", Rice: "🍚", Snacks: "🥨", Shampoo: "🧴", Tea: "🍵" };

// Shows the product photo, or a category tile when there is no photo or it fails to load.
export default function ProductImage({ product, height = 120 }) {
  const [failed, setFailed] = useState(null);
  const showPhoto = product.imageUrl && failed !== product.imageUrl;
  return <Box sx={{ height, bgcolor: tokens.paper, display: "grid", placeItems: "center", overflow: "hidden" }}>
    {showPhoto
      ? <Box component="img" src={product.imageUrl} alt={product.productName} loading="lazy" onError={() => setFailed(product.imageUrl)} sx={{ maxWidth: "100%", height, objectFit: "contain", p: 2 }} />
      : <Box aria-hidden sx={{ fontSize: height * 0.4, fontWeight: 700, color: tokens.slateLight }}>{ICONS[product.category] || product.category?.[0]?.toUpperCase()}</Box>}
  </Box>;
}
