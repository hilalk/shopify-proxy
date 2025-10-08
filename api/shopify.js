// api/shopify.js
export default async function handler(req, res) {
  // Allow your Framer preview + prod to call this
  const origin = req.headers.origin || "*";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    // CORS preflight
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const SHOP = "getthetote.myshopify.com"; // exact shop domain
    const API = `https://${SHOP}/api/2024-07/graphql.json`;

    const r = await fetch(API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Use the token from Vercel env (set in the next step)
        "X-Shopify-Storefront-Access-Token": process.env.SHOPIFY_STOREFRONT_TOKEN,
      },
      body: JSON.stringify(req.body),
    });

    const text = await r.text(); // pass through raw response
    res.status(r.status).send(text);
  } catch (e) {
    res.status(500).json({ error: "proxy_failed", detail: String(e?.message || e) });
  }
}
