// api/shopify.js
export default async function handler(req, res) {
  // Very permissive CORS to satisfy Framer preview + any custom headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS, GET");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With, X-Shopify-Storefront-Access-Token"
  );
  res.setHeader("Vary", "Origin");

  // Preflight
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  // Health check (GET): lets you hit /api/shopify in a browser
  if (req.method === "GET") {
    return res.status(200).json({ ok: true });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const SHOP = "getthetote.myshopify.com";
    const API = `https://${SHOP}/api/2024-07/graphql.json`;

    const body =
      typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body;

    const r = await fetch(API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": process.env.SHOPIFY_STOREFRONT_TOKEN,
      },
      body: JSON.stringify(body),
    });

    const text = await r.text();

    // 🔎 log to Vercel Runtime Logs
    console.log("SHOPIFY RESPONSE", {
      status: r.status,
      ok: r.ok,
      url: API,
      bodyPreview: text.slice(0, 300),
    });

    // pass response through
    res.status(r.status).send(text);
  } catch (e) {
    console.error("PROXY ERROR", e);
    res.status(500).json({ error: "proxy_failed", detail: String(e?.message || e) });
  }
}
