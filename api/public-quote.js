const FALLBACK_QUOTES = {"OS-1025":{"id":"qtsbx-sbx_bk_80750","quoteNumber":"OS-1025","customerName":"Mobile Calendar Caller","customerEmail":"","customerPhone":"(480) 555-0195","serviceTitle":"2025 Rivian R1S · Full Interior Detail","amountUsd":289,"depositUsd":0,"status":"SENT","notes":"Fri, Dec 11 · 8:00 AM - 10:30 AM · $0 due today, pay after walk-around","createdAt":"2026-12-12T00:04:40.750Z"},"OS-1024":{"id":"qtsbx-sbx_bk_79906","quoteNumber":"OS-1024","customerName":"Mobile Van Caller","customerEmail":"","customerPhone":"(480) 555-0194","serviceTitle":"2024 Lexus GX550 · Full Interior Reset · Monthly Plan ($100 Off)","amountUsd":189,"depositUsd":0,"status":"SENT","notes":"Mon, Dec 14 · 8:00 AM - 10:30 AM · $0 due today, pay after walk-around","createdAt":"2026-12-12T00:04:39.907Z"},"OS-1020":{"id":"qtsbx-sbx_bk_101","quoteNumber":"OS-1020","customerName":"Marcus Vance","customerEmail":"","customerPhone":"(480) 555-0142","serviceTitle":"2024 Toyota 4Runner · Full Interior Detail","amountUsd":289,"depositUsd":0,"status":"SENT","notes":"Sat, Dec 12 · 8:00 AM - 10:30 AM · $0 due today, pay after walk-around","createdAt":"2026-12-10T16:00:00Z"},"OS-1021":{"id":"qtsbx-sbx_bk_102","quoteNumber":"OS-1021","customerName":"Devon Mercer","customerEmail":"","customerPhone":"(480) 555-0188","serviceTitle":"2024 Porsche 911 Carrera · 5-Year Ceramic Coating","amountUsd":899,"depositUsd":0,"status":"SENT","notes":"Mon, Dec 14 · 8:00 AM - 10:30 AM · $0 due today, pay after walk-around","createdAt":"2026-12-10T14:45:00Z"},"OS-1022":{"id":"qtsbx-sbx_bk_104","quoteNumber":"OS-1022","customerName":"Desert Air Mechanical","customerEmail":"","customerPhone":"(480) 555-0163","serviceTitle":"8 Ford Transit Service Vans · Monthly On-Site Fleet Wash · 15% Volume Rate","amountUsd":1160,"depositUsd":0,"status":"SENT","notes":"Tue, Dec 15 · 8:00 AM - 10:30 AM · On-site fleet rate","createdAt":"2026-12-10T12:55:00Z"},"OS-1023":{"id":"qtsbx-sbx_bk_103","quoteNumber":"OS-1023","customerName":"Rachel Foster","customerEmail":"","customerPhone":"(480) 555-0194","serviceTitle":"2023 Chevy Tahoe · Full Interior Detail · Bi-Monthly Plan · $80 Off","amountUsd":249,"depositUsd":0,"status":"PAID","notes":"Thu, Dec 10 · 10:30 AM - 1:00 PM · Paid in full after walk-around","createdAt":"2026-12-09T18:20:00Z"}};

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Cache-Control", "no-store, must-revalidate");
}

function getFallbackQuotes() {
  return FALLBACK_QUOTES;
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

  const fbMap = getFallbackQuotes();
  const fbQuote = fbMap[quoteId.toUpperCase()];
  if (req.method === "GET" && fbQuote) {
    return res.status(200).json({ ok: true, quote: fbQuote, availableAddOns: [], suggestedDates: [], paymentUrl: null });
  }

  return res.status(502).json({ ok: false, error: "Could not reach Orange Sky estimate server." });
}
