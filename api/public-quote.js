function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Cache-Control", "no-store, must-revalidate");
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  const host = req.headers.host || "orange-sky-detailing.vercel.app";
  const url = new URL(req.url || "/api/public-quote", "https://" + host);
  const clientId = String(url.searchParams.get("clientId") || "orangesky").trim();
  const quoteId = String(url.searchParams.get("quoteId") || "").trim();

  if (!quoteId) {
    return res.status(400).json({ ok: false, error: "Quote ID is required." });
  }

  let parsedBody = {};
  if (req.method === "POST") {
    if (typeof req.body === "string") {
      try {
        parsedBody = JSON.parse(req.body || "{}");
      } catch {
        parsedBody = {};
      }
    } else if (req.body && typeof req.body === "object") {
      parsedBody = req.body;
    }
  }

  const targetPath = "/api/public/quote/" + encodeURIComponent(clientId) + "/" + encodeURIComponent(quoteId);
  const init = {
    method: req.method === "POST" ? "POST" : "GET",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    ...(req.method === "POST" ? { body: JSON.stringify(parsedBody) } : {}),
  };

  for (const base of ["https://crm.meetbulldog.com", "https://meetbulldog.com"]) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7500);
      const upRes = await fetch(base + targetPath, { ...init, signal: ctrl.signal });
      clearTimeout(timer);
      const data = await upRes.json().catch(() => null);
      if (data && typeof data === "object") {
        return res.status(upRes.status).json(data);
      }
    } catch {
      // try fallback
    }
  }

  return res.status(502).json({ ok: false, error: "Could not reach Orange Sky estimate server." });
}
