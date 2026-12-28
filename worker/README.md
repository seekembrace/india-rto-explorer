# Live Parivahan CORS Proxy (Cloudflare Worker)

Because `analytics.parivahan.gov.in` sends `Cross-Origin-Resource-Policy: same-origin` with no CORS headers, a browser on GitHub Pages cannot query it directly.

Deploy this tiny Worker on Cloudflare's free tier to enable live refresh on every page load:

```bash
cd worker
npx wrangler login
npx wrangler deploy
```

You will receive a URL like `https://india-rto-explorer-proxy.<your-subdomain>.workers.dev`.

## Wire it to the frontend

Either:
1. Click the **Settings (gear)** icon in the app header and paste your Worker URL (saved in `localStorage`), **or**
2. Set `VITE_PROXY_URL` as a GitHub Actions repository variable (`Settings → Secrets and variables → Actions → Variables`) so every Pages build points to it automatically.

> Note: Parivahan sometimes blocks certain datacenter IP ranges. If the proxy returns HTTP 502 or times out, the app automatically falls back to the latest verified static JSON snapshot in `public/data/`.
