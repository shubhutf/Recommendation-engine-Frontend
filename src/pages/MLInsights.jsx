import { useEffect, useState } from "react";
import { Alert, Box, CircularProgress, Grid, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from "@mui/material";
import { getMLInsights } from "../api/client.js";

const ENGINES = [
  ["model", "This model"],
  ["bought_before_then_popular", "Bought before, then popular"],
  ["most_popular", "Most popular"],
  ["rules", "Fixed rules (price match)"],
  ["cheapest", "Cheapest"],
  ["random", "Random order"],
];
const FEATURES = {
  price_log_ratio: "Price compared with the original", price_gap: "Size of the price difference", price_rank: "Price rank among options", same_brand: "Same brand as the original",
  brand_share_category: "How often they buy this brand here", brand_share_all: "How often they buy this brand anywhere", usual_price_gap: "Distance from their usual price",
  product_share: "How often they bought this product", bought_before: "Bought this product before", days_since_bought: "Days since they bought it",
  popularity_share: "Share of recent sales", popularity_rank: "Popularity rank among options", trend: "Sales rising or falling",
};
const MEASURES = {
  hit_at_3: { label: "In top 3", help: "How often the product they really chose was one of the three shown.", format: v => `${(v * 100).toFixed(1)}%` },
  ndcg_at_3: { label: "NDCG@3", help: "1.0 means the product they chose was always ranked first.", format: v => v.toFixed(3) },
  mrr: { label: "MRR", help: "1.0 means the chosen product was always first; 0.5 is about second place.", format: v => v.toFixed(3) },
};
const REMOVALS = [["none", "Nothing"], ["without purchase history", "Purchase history"], ["without popularity", "Popularity"], ["without price", "Price"]];
const pct = value => `${(value * 100).toFixed(1)}%`;
const date = value => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Bars({ rows, max, highlight, format }) {
  return <Stack spacing={1.25} role="list">
    {rows.map(({ key, label, value }) => <Tooltip key={key} title={`${label}: ${format(value)}`} followCursor>
      <Box role="listitem" sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 56px", sm: "220px 1fr 56px" }, columnGap: 2, alignItems: "center", py: 0.25 }}>
        <Typography variant="body2" sx={{ gridColumn: { xs: "1 / -1", sm: "auto" }, fontWeight: key === highlight ? 700 : 400 }}>{label}</Typography>
        <Box sx={{ height: 16 }}><Box sx={{ width: `${value / max * 100}%`, minWidth: 2, height: "100%", transition: "width 350ms ease", borderRadius: "0 4px 4px 0", bgcolor: !highlight || key === highlight ? "#5E8F0E" : "#A9B3AB" }} /></Box>
        <Typography variant="body2" sx={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: key === highlight ? 700 : 400 }}>{format(value)}</Typography>
      </Box>
    </Tooltip>)}
  </Stack>;
}
function Choice({ label, value, onChange, options }) {
  return <ToggleButtonGroup exclusive size="small" value={value} onChange={(_, next) => next && onChange(next)} aria-label={label} sx={{ flexWrap: "wrap" }}>
    {options.map(([key, text]) => <ToggleButton key={key} value={key} sx={{ textTransform: "none", px: 1.5 }}>{text}</ToggleButton>)}
  </ToggleButtonGroup>;
}
// Each bar keeps its place and colour when the measure or the shoppers change.
function Explorer({ metrics }) {
  const [measure, setMeasure] = useState("hit_at_3");
  const [group, setGroup] = useState("all");
  const { help, format } = MEASURES[measure];
  const scope = group === "all" ? metrics : metrics.new_to_shopper;
  const best = ENGINES.reduce((a, b) => scope.engines[b[0]][measure] > scope.engines[a[0]][measure] ? b : a);
  return <>
    <Stack direction="row" sx={{ gap: 1.5, flexWrap: "wrap", mb: 2 }}>
      <Choice label="Measure" value={measure} onChange={setMeasure} options={Object.entries(MEASURES).map(([key, m]) => [key, m.label])} />
      <Choice label="Shoppers" value={group} onChange={setGroup} options={[["all", "Every switch"], ["new", "New product for them"]]} />
    </Stack>
    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{help} Based on {scope.requests.toLocaleString("en-IN")} switches.</Typography>
    <Bars rows={ENGINES.map(([key, label]) => ({ key, label, value: scope.engines[key][measure] }))} max={1} highlight="model" format={format} />
    <Typography aria-live="polite" sx={{ mt: 2.5 }}><b>{best[0] === "model" ? "The model" : `“${best[1]}”`} does best here</b>, with {format(scope.engines[best[0]][measure])}{best[0] === "model" ? "." : ` against ${format(scope.engines.model[measure])} for the model.`}</Typography>
  </>;
}
function TakeAway({ full, ablation }) {
  const [removed, setRemoved] = useState("none");
  const value = removed === "none" ? full : ablation[removed];
  const drop = full - value;
  return <>
    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>We retrained the model without each kind of information. Pick one to see what it costs.</Typography>
    <Choice label="Information removed" value={removed} onChange={setRemoved} options={REMOVALS} />
    <Typography variant="h3" component="p" sx={{ mt: 2.5, fontVariantNumeric: "tabular-nums" }}>{value.toFixed(3)}</Typography>
    <Typography variant="body2" color="text.secondary">NDCG@3 on the same test shoppers</Typography>
    <Box sx={{ position: "relative", height: 16, my: 2, bgcolor: "#E2E6DF", borderRadius: "0 4px 4px 0" }}>
      <Box sx={{ width: `${value * 100}%`, height: "100%", bgcolor: "#5E8F0E", borderRadius: "0 4px 4px 0", transition: "width 350ms ease" }} />
      <Box aria-hidden sx={{ position: "absolute", top: -4, bottom: -4, left: `${full * 100}%`, width: "2px", bgcolor: "#12201A" }} />
    </Box>
    <Typography aria-live="polite" variant="body2">{removed === "none" ? "This is the full model. The dark line marks its score." : drop < 0.005 ? `Almost no change (${drop.toFixed(3)} lower). The model barely needs it.` : `${drop.toFixed(3)} lower than the full model.`}</Typography>
  </>;
}
const Panel = ({ title, children }) => <Paper variant="outlined" sx={{ p: 3, height: "100%" }}><Typography variant="h6" component="h2" sx={{ mb: 1 }}>{title}</Typography>{children}</Paper>;

export default function MLInsights() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    getMLInsights().then(value => { if (active) setData(value); }).catch(err => { if (active) setError(err.response?.data?.message || "The model report didn’t load."); });
    return () => { active = false; };
  }, []);
  if (error) return <Alert severity="warning">{error}</Alert>;
  if (!data) return <CircularProgress aria-label="Loading model report" />;
  const { metrics, limitation } = data.evaluation;
  if (!metrics.engines) return <Alert severity="info">The API is still serving an older model report. Deploy the new backend to see this page.</Alert>;
  const { model, rules, bought_before_then_popular: habit } = metrics.engines;
  const gain = metrics.model_vs.bought_before_then_popular;
  const set = data.dataset;
  return <Stack spacing={3}>
    <Box>
      <Typography variant="h4" component="h1">The shopper’s real choice is in our top 3 {Math.round(model.hit_at_3 * 100)}% of the time.</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 720 }}>Tested on {metrics.requests.toLocaleString("en-IN")} moments when a real grocery shopper switched products. Fixed rules manage {Math.round(rules.hit_at_3 * 100)}%, and suggesting what they bought before manages {Math.round(habit.hit_at_3 * 100)}%.</Typography>
    </Box>
    <Panel title="Ranking quality against simpler methods">
      <Explorer metrics={metrics} />
      <Typography variant="body2" sx={{ mt: 1.5, maxWidth: 760 }}>
        Most of the improvement comes from knowing what the shopper bought before. Across every switch, the model beats that simple habit rule by only {gain.ndcg_gain.toFixed(3)} NDCG@3 (95% interval {gain.ci95[0].toFixed(3)} to {gain.ci95[1].toFixed(3)}).
      </Typography>
    </Panel>
    <Grid container spacing={3}>
      {data.evaluation.ablation_ndcg_at_3 && <Grid size={12}><Panel title="Take something away from the model"><TakeAway full={model.ndcg_at_3} ablation={data.evaluation.ablation_ndcg_at_3} /></Panel></Grid>}
      <Grid size={{ xs: 12, lg: 7 }}><Panel title="What the model pays attention to">
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Share of XGBoost split gain. It shows what the model uses, not what causes a purchase.</Typography>
        <Bars rows={data.feature_importance.slice(0, 7).map(r => ({ key: r.feature, label: FEATURES[r.feature] || r.feature, value: r.importance }))} max={data.feature_importance[0].importance} format={pct} />
      </Panel></Grid>
      <Grid size={{ xs: 12, lg: 5 }}><Panel title="Where it’s weaker">
        <Typography variant="body2" sx={{ mb: 1.5 }}>When the shopper picked something they had never bought ({metrics.new_to_shopper.requests.toLocaleString("en-IN")} cases), simply showing popular products does better: {metrics.new_to_shopper.engines.most_popular.ndcg_at_3.toFixed(3)} against {metrics.new_to_shopper.engines.model.ndcg_at_3.toFixed(3)}.</Typography>
        <Typography variant="body2">{limitation}</Typography>
      </Panel></Grid>
      <Grid size={{ xs: 12, lg: 7 }}><Panel title="All the numbers">
        <Box sx={{ overflowX: "auto" }}><Table size="small"><TableHead><TableRow><TableCell>Method</TableCell>{["NDCG@3", "In top 3", "MRR"].map(h => <TableCell key={h} align="right">{h}</TableCell>)}</TableRow></TableHead><TableBody>
          {ENGINES.map(([key, label]) => <TableRow key={key}><TableCell>{label}</TableCell><TableCell align="right">{metrics.engines[key].ndcg_at_3.toFixed(3)}</TableCell><TableCell align="right">{pct(metrics.engines[key].hit_at_3)}</TableCell><TableCell align="right">{metrics.engines[key].mrr.toFixed(3)}</TableCell></TableRow>)}
        </TableBody></Table></Box>
      </Panel></Grid>
      <Grid size={{ xs: 12, lg: 5 }}><Panel title="Data and training">
        <Typography variant="body2">{set.name}: {set.transactions.toLocaleString("en-IN")} grocery purchase lines from {set.households.toLocaleString("en-IN")} households, giving {set.switch_requests.toLocaleString("en-IN")} product switches.</Typography>
        <Stack sx={{ mt: 1.5 }} spacing={0.5}>{[["train", "Learned from"], ["validation", "Tuned on"], ["test", "Tested on"]].map(([key, label]) => <Typography variant="body2" key={key}>{label} {date(data.split[key].start)} to {date(data.split[key].end)}</Typography>)}</Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Model {data.version}, {data.trees} trees. Shoppers with fewer than {data.coldStart.minimumDistinctProducts} products in their history get the fixed rules.</Typography>
      </Panel></Grid>
    </Grid>
  </Stack>;
}
