# Restock frontend

The web app for [Restock](https://github.com/shubhutf/Recommendation-engine-backend), which suggests the three best substitutes when a grocery product is out of stock.

[Live demo](https://recommendation-engine-frontend-kappa.vercel.app). The free servers sleep, so the first load can take a minute.

![Substitutes for an out-of-stock product](screenshots/recommendations.png)

## Pages

- **Dashboard:** a try-it shelf. Tap a product to sell it out and see live substitutes from the API.
- **Find a substitute:** pick an out-of-stock product and compare three alternatives as cards or side by side. Signed-in shoppers can also rate them. After 5 different products, the ranking becomes personal.
- **How well it works:** the model's test results on real grocery purchases, compared with simpler methods, including where it does worse. Switch the measure or shopper group, or take information away from the model to see its score drop.
- **Cart:** change quantities and place a demo order. There is no payment. For signed-in shoppers, buying a suggested substitute is recorded and shapes later suggestions.
- **Analytics:** real activity in the app, with click rate by engine and position.
- **Products and Inventory:** search, filter and sort the catalog; admins can edit products and stock.

![Model results compared with simpler methods](screenshots/ml-insights.png)

## Run it

Start the backend first (`docker compose up --build` in the backend repo), then:

```bash
npm ci
npm run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173`. The app calls `http://127.0.0.1:5000/api/v1` unless `VITE_API_BASE_URL` is set; copy `.env.example` to `.env` to change it. `npm run lint` and `npm run build` check the code.

## Built with

React 19, Vite, MUI and React Router. Pages load on demand. All numbers come from the API; nothing is hard-coded in the UI. Sign-in tokens are kept in `sessionStorage`, and the API checks permissions on every request.

On Vercel, set `VITE_API_BASE_URL` to the API address ending in `/api/v1`. `vercel.json` sends every path to React Router.
