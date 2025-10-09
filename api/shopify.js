// /api/shopify.js — Vercel serverless proxy for Shopify Storefront (Headless)

export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS, GET");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With, X-Shopify-Storefront-Access-Token"
  );
  res.setHeader("Vary", "Origin");

  // Preflight
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Env kontrolü
  const SHOP = "getthetote.myshopify.com";
  const TOKEN = process.env.SHOPIFY_STOREFRONT_TOKEN;
  if (!TOKEN) {
    return res.status(500).json({ error: "Missing env SHOPIFY_STOREFRONT_TOKEN" });
  }

  // Health check
  if (req.method === "GET") {
    return res.status(200).json({ ok: true, shop: SHOP, tokenPresent: true });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const API = `https://${SHOP}/api/2024-10/graphql.json`; // ↑ versiyon güncel
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body;
    const { query, variables } = body || {};
    if (!query) {
      return res.status(400).json({ error: "Missing GraphQL 'query' in body" });
    }

    const upstream = await fetch(API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": TOKEN,
      },
      body: JSON.stringify({ query, variables }),
    });

    // Güvenli parse (Shopify bazen boş body ile dönebilir)
    let json = null;
    const text = await upstream.text();
    try { json = text ? JSON.parse(text) : null; } catch { /* ignore */ }

    // Log (Runtime Logs’ta göreceksin)
    console.log("SHOPIFY RESPONSE", {
      status: upstream.status,
      ok: upstream.ok,
      url: API,
      preview: text.slice(0, 300),
    });

    // Hata geçişi
    if (!upstream.ok) {
      return res.status(upstream.status).send(text || JSON.stringify({ error: "upstream_failed" }));
    }

    // JSON varsa JSON döndür, yoksa raw text
    if (json) return res.status(200).json(json);
    return res.status(200).send(text);
  } catch (e) {
    console.error("PROXY ERROR", e);
    return res.status(500).json({ error: "proxy_failed", detail: String(e?.message || e) });
  }
}
