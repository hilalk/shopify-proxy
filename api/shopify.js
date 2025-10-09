// /api/shopify.js — Robust CORS + Shopify Storefront proxy

export default async function handler(req, res) {
  const ORIGIN = req.headers.origin || "*";

  // Always set CORS
  res.setHeader("Access-Control-Allow-Origin", ORIGIN);
  res.setHeader("Vary", "Origin"); // so different origins cache separately
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS, GET");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With, X-Shopify-Storefront-Access-Token"
  );
  res.setHeader("Access-Control-Max-Age", "86400");

  // --- Preflight (very important) ---
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Env check early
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
    const API = `https://${SHOP}/api/2024-10/graphql.json`;
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body;
    const { query, variables } = body || {};
    if (!query) return res.status(400).json({ error: "Missing GraphQL 'query' in body" });

    const upstream = await fetch(API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": TOKEN,
      },
      body: JSON.stringify({ query, variables }),
    });

    const text = await upstream.text();
    // Log to Vercel → Runtime Logs
    console.log("SHOPIFY RESPONSE", {
      status: upstream.status,
      ok: upstream.ok,
      preview: text.slice(0, 300),
    });

    // Pass JSON or raw text through (but keep our CORS headers)
    try {
      const json = text ? JSON.parse(text) : null;
      if (!upstream.ok) return res.status(upstream.status).json(json ?? { error: "upstream_error" });
      return res.status(200).json(json);
    } catch {
      if (!upstream.ok) return res.status(upstream.status).send(text);
      return res.status(200).send(text);
    }
  } catch (e) {
    console.error("PROXY ERROR", e);
    return res.status(500).json({ error: "proxy_failed", detail: String(e?.message || e) });
  }
}
