const FALLBACK_QUOTES = {"OS-1025":{"id":"qtsbx-sbx_bk_80750","quoteNumber":"OS-1025","customerName":"Mobile Calendar Caller","customerEmail":"","customerPhone":"(480) 555-0195","serviceTitle":"2025 Rivian R1S · Full Interior Detail","amountUsd":289,"depositUsd":0,"status":"SENT","notes":"Fri, Dec 11 · 8:00 AM - 10:30 AM · $0 due today, pay after walk-around","createdAt":"2026-12-12T00:04:40.750Z"},"OS-1024":{"id":"qtsbx-sbx_bk_79906","quoteNumber":"OS-1024","customerName":"Mobile Van Caller","customerEmail":"","customerPhone":"(480) 555-0194","serviceTitle":"2024 Lexus GX550 · Full Interior Reset · Monthly Plan ($100 Off)","amountUsd":189,"depositUsd":0,"status":"SENT","notes":"Mon, Dec 14 · 8:00 AM - 10:30 AM · $0 due today, pay after walk-around","createdAt":"2026-12-12T00:04:39.907Z"},"OS-1020":{"id":"qtsbx-sbx_bk_101","quoteNumber":"OS-1020","customerName":"Marcus Vance","customerEmail":"","customerPhone":"(480) 555-0142","serviceTitle":"2024 Toyota 4Runner · Full Interior Detail","amountUsd":289,"depositUsd":0,"status":"SENT","notes":"Sat, Dec 12 · 8:00 AM - 10:30 AM · $0 due today, pay after walk-around","createdAt":"2026-12-10T16:00:00Z"},"OS-1021":{"id":"qtsbx-sbx_bk_102","quoteNumber":"OS-1021","customerName":"Devon Mercer","customerEmail":"","customerPhone":"(480) 555-0188","serviceTitle":"2024 Porsche 911 Carrera · 5-Year Ceramic Coating","amountUsd":899,"depositUsd":0,"status":"SENT","notes":"Mon, Dec 14 · 8:00 AM - 10:30 AM · $0 due today, pay after walk-around","createdAt":"2026-12-10T14:45:00Z"},"OS-1022":{"id":"qtsbx-sbx_bk_104","quoteNumber":"OS-1022","customerName":"Desert Air Mechanical","customerEmail":"","customerPhone":"(480) 555-0163","serviceTitle":"8 Ford Transit Service Vans · Monthly On-Site Fleet Wash · 15% Volume Rate","amountUsd":1160,"depositUsd":0,"status":"SENT","notes":"Tue, Dec 15 · 8:00 AM - 10:30 AM · On-site fleet rate","createdAt":"2026-12-10T12:55:00Z"},"OS-1023":{"id":"qtsbx-sbx_bk_103","quoteNumber":"OS-1023","customerName":"Rachel Foster","customerEmail":"","customerPhone":"(480) 555-0194","serviceTitle":"2023 Chevy Tahoe · Full Interior Detail · Bi-Monthly Plan · $80 Off","amountUsd":249,"depositUsd":0,"status":"PAID","notes":"Thu, Dec 10 · 10:30 AM - 1:00 PM · Paid in full after walk-around","createdAt":"2026-12-09T18:20:00Z"}};

function escHtml(raw) {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDayShort(iso) {
  const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(String(iso || "").trim());
  if (!m) return String(iso || "");
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0));
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return DAYS[d.getUTCDay()] + ", " + MONS[d.getUTCMonth()] + " " + d.getUTCDate();
}

function defaultWorkingDates(tz) {
  let y0;
  let m0;
  let d0;
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz && tz !== "Local" ? tz : undefined,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .format(new Date())
      .split("-")
      .map(Number);
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
      y0 = parts[0];
      m0 = parts[1] - 1;
      d0 = parts[2];
    }
  } catch {
    // Fallback below
  }
  if (y0 === undefined) {
    const localNow = new Date();
    y0 = localNow.getFullYear();
    m0 = localNow.getMonth();
    d0 = localNow.getDate();
  }
  const out = [];
  for (let i = 1; i <= 10 && out.length < 4; i += 1) {
    const dt = new Date(Date.UTC(y0, m0, d0 + i, 12, 0, 0));
    if (dt.getUTCDay() === 0) continue;
    const iso =
      dt.getUTCFullYear() +
      "-" +
      String(dt.getUTCMonth() + 1).padStart(2, "0") +
      "-" +
      String(dt.getUTCDate()).padStart(2, "0");
    out.push({ iso, label: formatDayShort(iso) });
  }
  return out;
}

function defaultAddOnsForTitle(title, amountUsd) {
  const lower = String(title || "").toLowerCase();
  if (Number(amountUsd || 0) <= 0) return [];
  if (/fleet|transit|vans|trucks|commercial/i.test(lower)) {
    return [{ id: "os-addon-fleet-cab", label: "Cab Interior Vacuum & Wipe-Down", priceUsd: 240 }];
  }
  if (/ceramic|stack|paint correction|polish/i.test(lower)) {
    return [
      { id: "os-addon-wheels", label: "Wheel Faces & Brake Calipers Ceramic Coating", priceUsd: 150 },
      { id: "os-addon-glass", label: "Windshield & All Exterior Glass Coating", priceUsd: 95 },
    ];
  }
  const list = [];
  if (!lower.includes("monthly") && Number(amountUsd) >= 229) {
    list.push({ id: "os-addon-monthly", label: "Monthly Upkeep Plan · Save $100/visit", priceUsd: -100 });
  }
  if (!lower.includes("exterior")) {
    list.push({ id: "os-addon-ext", label: "Exterior Hand Wash & Paint Sealant", priceUsd: 85 });
  }
  list.push({ id: "os-addon-pet", label: "Pet Hair & Ozone Odor Treatment", priceUsd: 55 });
  return list;
}

function inclusionsForTitle(title) {
  const lower = String(title || "").toLowerCase();
  if (/fleet|transit|vans|trucks|commercial/i.test(lower)) {
    return [
      "On-site fleet service at your yard with onboard DI water",
      "Zero lost crew hours or drive-through downtime",
      "Consolidated fleet invoice after walk-around inspection",
    ];
  }
  if (/ceramic|stack|paint correction|polish/i.test(lower)) {
    return [
      "Iron decon, clay bar & RUPES machine polish included",
      "3-to-8 year Arizona UV & hard-water protection",
      "100% Walk-Around Guarantee before payment",
    ];
  }
  return [
    "Spot-free water & quiet power onboard",
    "Steam sanitize, carpet extraction & leather care",
    "100% Walk-Around Guarantee before payment",
  ];
}

export default async function handler(req, res) {
  const host = req.headers.host || "orange-sky-detailing.vercel.app";
  const url = new URL(req.url || "/q/OS-1020", "https://" + host);
  const sp = url.searchParams;
  const rawPathParts = url.pathname.split("/").filter(Boolean);
  const quoteId = String(
    sp.get("quoteId") || rawPathParts[rawPathParts.length - 1] || ""
  ).trim();
  const isPayFocus = sp.get("pay") === "1";

  let quotePayload = null;
  if (quoteId) {
    for (const base of ["https://crm.meetbulldog.com", "https://meetbulldog.com"]) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 7000);
        const upRes = await fetch(
          base + "/api/public/quote/orangesky/" + encodeURIComponent(quoteId),
          { headers: { Accept: "application/json" }, signal: ctrl.signal }
        );
        clearTimeout(timer);
        if (upRes.ok) {
          quotePayload = await upRes.json().catch(() => null);
          if (quotePayload && quotePayload.ok) break;
        }
      } catch {
        // try next
      }
    }
  }

  const fbQuote = !quotePayload && quoteId ? FALLBACK_QUOTES[quoteId.toUpperCase()] || null : null;
  const q = quotePayload && quotePayload.quote ? quotePayload.quote : fbQuote;
  const biz = quotePayload && quotePayload.business ? quotePayload.business : {
    businessName: "Orange Sky Detailing",
    ownerName: "Adam Schumacher",
    cityState: "Scottsdale & Phoenix Valley, AZ",
    phone: "(480) 452-4139",
  };
  const addOns = quotePayload && Array.isArray(quotePayload.availableAddOns)
    ? quotePayload.availableAddOns
    : q
      ? defaultAddOnsForTitle(q.serviceTitle, q.amountUsd)
      : [];
  const clientTz = String(
    req.headers["x-vercel-ip-timezone"] ||
      req.headers["cf-timezone"] ||
      sp.get("tz") ||
      ""
  ).trim();
  const rawDates = quotePayload && Array.isArray(quotePayload.suggestedDates) && quotePayload.suggestedDates.length
    ? quotePayload.suggestedDates
    : defaultWorkingDates(clientTz).map((d) => d.iso);
  const dateChips = quotePayload && Array.isArray(quotePayload.suggestedDateChips) && quotePayload.suggestedDateChips.length
    ? quotePayload.suggestedDateChips
    : rawDates.map((iso) => ({ iso, label: formatDayShort(iso) }));
  const windows = quotePayload && Array.isArray(quotePayload.suggestedWindows) && quotePayload.suggestedWindows.length
    ? quotePayload.suggestedWindows
    : ["8:00 AM Morning", "1:00 PM Midday"];
  const paymentUrl = quotePayload && quotePayload.paymentUrl ? String(quotePayload.paymentUrl) : "";

  const cleanCust = q ? String(q.customerName || "").replace(/\s*\(.*?\)\s*/g, "").trim() : "";
  const cleanTitle = q ? String(q.serviceTitle || "")
    .replace(/\s*\((?:Mid-SUV[^)]*|3-Row[^)]*|Coupe[^)]*|Interior Only|Lead Tech|'The Stack')\)/gi, "")
    .replace(/\s*\((?:-\$100|-\$80|-\$60|\$100 Off[^)]*|\$80 Off[^)]*|\$60 Off[^)]*)\)/gi, "")
    .trim() : "";
  const titleParts = cleanTitle ? cleanTitle.split(" · ").map((s) => s.trim()).filter(Boolean) : [];
  const mainHeadline = titleParts.length > 1 ? titleParts[0] : (q ? q.serviceTitle : "Custom Detail Estimate");
  const subPackage = titleParts.length > 1 ? titleParts.slice(1).join(" · ") : "Mobile Driveway Service";
  const inclusions = q ? inclusionsForTitle(q.serviceTitle) : [];
  const baseAmtNum = q ? Number(q.amountUsd || 0) : 0;

  const bootJson = JSON.stringify({
    quoteId,
    quote: q,
    addOns,
    dateChips,
    windows,
    paymentUrl,
    isPayFocus,
    bizPhone: biz.phone || "(480) 452-4139",
  })
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <meta name="robots" content="noindex, nofollow"/>
  <link rel="icon" type="image/webp" href="/images/contractors/orange-sky-detailing/fast/logo_trimmed.webp"/>
  <title>${q ? escHtml(q.quoteNumber + " · Estimate | Orange Sky Detailing") : "Estimate | Orange Sky Detailing"}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet"/>
  <style>
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    html,body{width:100%;max-width:100%;overflow-x:clip;background:#FAF7F2;color:#16100B;font-family:'Plus Jakarta Sans',system-ui,sans-serif;-webkit-font-smoothing:antialiased;line-height:1.45;font-variant-numeric:tabular-nums}
    a{color:inherit;text-decoration:none}
    button,input{font:inherit;font-variant-numeric:tabular-nums}
    .hdr{background:#17100C;border-bottom:1px solid #2E231C;padding:12px 16px}
    .hdr-in{max-width:640px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px}
    .hdr-logo{min-height:44px;display:inline-flex;align-items:center}
    .hdr-logo img{height:34px;width:auto;display:block}
    .btn-call{min-height:44px;padding:0 14px;border-radius:10px;border:1px solid rgba(255,255,255,.26);background:#241913;color:#FFFFFF;font-size:13px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap}
    .wrap{max-width:640px;margin:0 auto;padding:20px 16px 48px}
    .card{border-radius:16px;background:#FFFFFF;border:1px solid #E2D9CE;box-shadow:0 12px 32px rgba(22,16,11,.06);padding:20px;display:flex;flex-direction:column;gap:18px}
    @media(min-width:560px){.card{padding:26px;gap:20px}}
    .meta-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
    .kicker{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#933006}
    .status-tag{padding:5px 10px;border-radius:8px;font-size:12px;font-weight:800;background:#F6ECE2;color:#933006;border:1px solid #DFC9B6}
    .status-tag.is-ok{background:#EEF8F1;color:#14532D;border-color:#2E7D4B}
    .hero-split{display:flex;flex-direction:column;gap:12px;padding-bottom:16px;border-bottom:1px solid #ECE4DA}
    @media(min-width:520px){.hero-split{flex-direction:row;align-items:flex-start;justify-content:space-between;gap:16px}}
    h1{font-size:clamp(22px,4vw,28px);font-weight:800;letter-spacing:-0.025em;line-height:1.15;color:#16100B}
    .pkg-sub{margin-top:4px;font-size:15px;font-weight:700;color:#5A4E44}
    .price-col{text-align:left}
    @media(min-width:520px){.price-col{text-align:right;flex-shrink:0}}
    .price-big{font-size:clamp(30px,5vw,38px);font-weight:800;letter-spacing:-0.03em;line-height:1;color:#16100B}
    .risk-note{margin-top:5px;font-size:12px;font-weight:700;color:#14532D}
    .inc-list{list-style:none;display:flex;flex-direction:column;gap:7px}
    .inc-list li{font-size:13px;font-weight:600;color:#3D332B;display:flex;align-items:flex-start;gap:8px}
    .inc-chk{color:#933006;font-weight:800;flex-shrink:0}
    .sec-lbl{font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#5A4E44;margin-bottom:8px;display:block}
    .addons{display:flex;flex-direction:column;gap:8px}
    .addon-btn{width:100%;min-height:48px;padding:10px 12px;border-radius:10px;border:1.5px solid #E2D9CE;background:#FAF7F2;color:#16100B;display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;cursor:pointer}
    .addon-btn.is-on{border-color:#F06923;background:#FDF4EC}
    .addon-left{display:flex;align-items:center;gap:10px;min-width:0}
    .chk-box{width:20px;height:20px;border-radius:6px;border:1.5px solid #9A8B7D;background:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:#16100B;flex-shrink:0}
    .addon-btn.is-on .chk-box{background:#F06923;border-color:#F06923;color:#16100B}
    .addon-lbl{font-size:13px;font-weight:700;line-height:1.3}
    .addon-val{font-size:13px;font-weight:800;white-space:nowrap;color:#16100B}
    .addon-val.is-save{color:#14532D}
    .lock-box{padding-top:16px;border-top:1px solid #ECE4DA;display:flex;flex-direction:column;gap:14px}
    .chip-row{display:flex;flex-wrap:wrap;gap:8px}
    .chip-btn{min-height:44px;padding:0 12px;border-radius:10px;border:1.5px solid #D8CDC0;background:#FFFFFF;color:#16100B;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
    .chip-btn.is-on{background:#17100C;color:#FFFFFF;border-color:#17100C}
    .win-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    input[type="text"],input[type="date"]{width:100%;min-height:48px;padding:10px 14px;border-radius:10px;border:1.5px solid #C6B7A7;background:#FAF7F2;color:#16100B;font-size:16px;font-weight:600}
    .btn-primary{width:100%;min-height:54px;padding:12px 18px;border-radius:12px;border:0;background:#F06923;color:#16100B;font-size:16px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
    .btn-primary:hover{background:#DF5B16}
    .btn-primary:disabled{opacity:.6;cursor:wait}
    .err{padding:10px 12px;border-radius:10px;background:#FDF0EE;color:#8C1D13;border:1px solid #B85A50;font-size:13px;font-weight:700;display:none}
    .ok-card{padding:18px;border-radius:12px;background:#EEF8F1;border:1.5px solid #2E7D4B;color:#14532D;display:flex;flex-direction:column;gap:12px}
    .ok-card h2{font-size:20px;font-weight:800;color:#14532D}
    .ok-meta{font-size:14px;font-weight:700;color:#16100B}
    .pay-card{padding:18px;border-radius:12px;background:#FAF7F2;border:1.5px solid #DFC9B6;display:flex;flex-direction:column;gap:12px}
    .pay-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
    .pay-grid{display:grid;grid-template-columns:1fr;gap:10px}
    @media(min-width:520px){.pay-grid{grid-template-columns:1fr 1fr}}
    .cta-row{display:flex;flex-wrap:wrap;gap:8px}
    .btn-dark{min-height:46px;padding:0 16px;border-radius:10px;background:#17100C;color:#FFFFFF;font-size:13px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}
    .proof-foot{text-align:center;font-size:12px;font-weight:600;color:#5A4E44;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px}
    .proof-foot a{color:#933006;font-weight:800;text-decoration:underline;min-height:44px;padding:0 6px;display:inline-flex;align-items:center}
    button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid #F06923;outline-offset:2px}
  </style>
</head>
<body>
  <header class="hdr">
    <div class="hdr-in">
      <a href="/" class="hdr-logo" aria-label="Orange Sky Detailing"><img src="/images/contractors/orange-sky-detailing/fast/logo_trimmed.webp" alt="Orange Sky Detailing" width="150" height="34"/></a>
      <a href="tel:+14804524139" class="btn-call">Call (480) 452-4139</a>
    </div>
  </header>
  <main class="wrap">
    ${!q ? `
      <section class="card">
        <div class="kicker">ORANGE SKY DETAILING</div>
        <h1>Estimate Not Found</h1>
        <p style="font-size:15px;color:#3D332B;">We could not find estimate <strong>${escHtml(quoteId)}</strong>. Call or text Adam at (480) 452-4139 or book online.</p>
        <a href="/" class="btn-primary">Go to Booking Calendar</a>
      </section>
    ` : `
      <article class="card">
        <div class="meta-row">
          <div class="kicker">ESTIMATE #${escHtml(q.quoteNumber)} &middot; FOR ${escHtml(cleanCust.toUpperCase())}</div>
          <span class="status-tag ${q.status === 'PAID' || q.status === 'APPROVED' ? 'is-ok' : ''}" id="statusPill">
            ${q.status === 'PAID' ? 'Paid' : q.status === 'APPROVED' ? 'Confirmed' : 'Ready to Confirm'}
          </span>
        </div>

        <div class="hero-split">
          <div>
            <h1>${escHtml(mainHeadline)}</h1>
            <div class="pkg-sub">${escHtml(subPackage)}</div>
          </div>
          <div class="price-col">
            <div class="price-big" id="totalDisp">${baseAmtNum > 0 ? '$' + baseAmtNum.toLocaleString() : 'Free Walkthrough'}</div>
            <div class="risk-note">${Number(q.depositUsd || 0) > 0 ? '$' + Number(q.depositUsd).toLocaleString() + ' deposit · balance after walk-around' : '$0 due today · Pay after walk-around'}</div>
          </div>
        </div>

        <ul class="inc-list">
          ${inclusions.map((txt) => '<li><span class="inc-chk">&#10003;</span><span>' + escHtml(txt) + '</span></li>').join("")}
        </ul>

        <div id="addonSection" style="display:${addOns.length && !isPayFocus && q.status !== 'PAID' ? 'block' : 'none'};">
          <span class="sec-lbl">Optional Savings &amp; Add-Ons</span>
          <div class="addons" id="addonWrap"></div>
        </div>

        <div id="approvedWrap" class="ok-card" style="display:${q.status === 'APPROVED' && !isPayFocus ? 'flex' : 'none'};">
          <h2 id="approvedTitle">You're Locked In, ${escHtml(cleanCust.split(' ')[0] || 'there')}!</h2>
          <div class="ok-meta" id="approvedMeta">${escHtml(q.preferredDate ? formatDayShort(q.preferredDate) : '')}${baseAmtNum > 0 ? ' · $' + baseAmtNum.toLocaleString() : ' · Custom Fleet Quote'}</div>
          <div class="cta-row">
            <a id="gcalLink" href="https://calendar.google.com/calendar/render?action=TEMPLATE" target="_blank" rel="noreferrer" class="btn-dark">Add to Calendar</a>
            <a href="sms:+14804524139?&body=${encodeURIComponent('Hi Adam, checking in on Estimate ' + q.quoteNumber + '!')}" class="btn-dark">Text Adam</a>
            ${paymentUrl && q.status !== 'PAID' && baseAmtNum > 0 ? '<a href="' + escHtml(paymentUrl) + '" target="_blank" rel="noreferrer" class="btn-primary" style="width:auto;min-height:46px;padding:0 16px;" id="payNowBtn">Pay via Square</a>' : ''}
          </div>
        </div>

        <form id="onsitePayForm" class="pay-card" style="display:${(q.status === 'APPROVED' || isPayFocus) && q.status !== 'PAID' && baseAmtNum > 0 ? 'flex' : 'none'};">
          <div class="pay-top">
            <div>
              <h2 style="font-size:18px;font-weight:800;color:#16100B;">Pay by Card</h2>
            </div>
            <div style="font-size:20px;font-weight:800;color:#16100B;" id="onsiteTotalDisp">$${baseAmtNum.toLocaleString()}</div>
          </div>
          <div>
            <span class="sec-lbl">Tip for your tech</span>
            <div class="chip-row" id="tipRow">
              <button type="button" class="chip-btn is-on" data-tip="0">No tip</button>
              <button type="button" class="chip-btn" data-tip="20">+$20</button>
              <button type="button" class="chip-btn" data-tip="40">+$40</button>
            </div>
          </div>
          <div class="pay-grid">
            <div>
              <label for="cardNameInput" class="sec-lbl" style="margin-bottom:4px;">Cardholder Name</label>
              <input type="text" id="cardNameInput" required value="${escHtml(cleanCust)}" placeholder="Full Name on Card"/>
            </div>
            <div>
              <label for="cardNumInput" class="sec-lbl" style="margin-bottom:4px;">Card Number</label>
              <input type="text" id="cardNumInput" required value="4242 4242 4242 4242" placeholder="4242 4242 4242 4242"/>
            </div>
            <div>
              <label for="cardExpInput" class="sec-lbl" style="margin-bottom:4px;">Expiration</label>
              <input type="text" id="cardExpInput" required value="08/29" placeholder="MM/YY"/>
            </div>
            <div>
              <label for="cardCvcInput" class="sec-lbl" style="margin-bottom:4px;">Security Code</label>
              <input type="text" id="cardCvcInput" required value="424" placeholder="CVC"/>
            </div>
          </div>
          <div class="err" id="payErrBox" role="alert"></div>
          <button type="submit" class="btn-primary" id="btnPayOnsite">Pay $${baseAmtNum.toLocaleString()}</button>
        </form>

        <div id="paidReceiptWrap" class="ok-card" style="display:${q.status === 'PAID' ? 'flex' : 'none'};">
          <h2>Paid in Full · Thank You!</h2>
          <div class="ok-meta" id="paidReceiptMeta">$${baseAmtNum.toLocaleString()} paid. Love how your vehicle turned out? A quick Google review helps our local crew a ton.</div>
          <div class="cta-row">
            <a href="https://www.google.com/maps/search/?api=1&query=Orange+Sky+Detailing+Scottsdale+AZ" target="_blank" rel="noreferrer" class="btn-primary" style="width:auto;min-height:46px;padding:0 16px;">Leave a Google Review</a>
            <a href="sms:+14804524139" class="btn-dark">Text Adam</a>
          </div>
        </div>

        <form id="approveForm" class="lock-box" style="display:${q.status === 'APPROVED' || q.status === 'PAID' || isPayFocus ? 'none' : 'flex'};">
          <div class="err" id="errBox" role="alert"></div>
          <div>
            <span class="sec-lbl">Preferred Day</span>
            <div class="chip-row" id="dateRow"></div>
            <div id="customDateWrap" style="display:none;margin-top:8px;">
              <input type="date" id="prefDateInput" aria-label="Pick custom date" value="${escHtml(q.preferredDate || (dateChips[0] && dateChips[0].iso) || '')}"/>
            </div>
          </div>
          <div>
            <span class="sec-lbl">Arrival Window</span>
            <div class="win-grid" id="winRow"></div>
          </div>
          <div>
            <label for="sigInput" class="sec-lbl" style="margin-bottom:6px;">Your Name</label>
            <input type="text" id="sigInput" required value="${escHtml(cleanCust)}" placeholder="Your full name"/>
          </div>
          <button type="submit" class="btn-primary" id="btnApprove">
            ${baseAmtNum > 0 ? 'Lock In My Spot · $' + baseAmtNum.toLocaleString() : 'Confirm On-Site Walkthrough'}
          </button>
          ${paymentUrl && isPayFocus && baseAmtNum > 0 ? '<a href="' + escHtml(paymentUrl) + '" target="_blank" rel="noreferrer" class="btn-dark" style="width:100%;">Pay Online Now</a>' : ''}
        </form>

        <div class="proof-foot">
          5.0&#9733; &middot; 37 Google Reviews &middot; Call or text <a href="tel:+14804524139">(480) 452-4139</a>
        </div>
      </article>
    `}
  </main>
  <script>
    (function () {
      const BOOT = ${bootJson};
      if (!BOOT.quote) return;
      const q = BOOT.quote;
      let selectedIds = Array.isArray(q.selectedAddOns) ? q.selectedAddOns.map((a) => a.id) : [];
      const prevDelta = Array.isArray(q.selectedAddOns) && q.approvedAt ? q.selectedAddOns.reduce((s, a) => s + Number(a.priceUsd || 0), 0) : 0;
      const rawAmt = Number(q.amountUsd || 0);
      const baseAmount = rawAmt <= 0 ? 0 : Math.max(49, rawAmt - prevDelta);
      let prefDate = q.preferredDate || (BOOT.dateChips && BOOT.dateChips[0] && BOOT.dateChips[0].iso) || "";
      let prefWin = (BOOT.windows && BOOT.windows[0]) || "8:00 AM Morning";
      let showOtherDate = false;

      function calcTotal() {
        const d = (BOOT.addOns || []).filter((a) => selectedIds.includes(a.id)).reduce((s, a) => s + Number(a.priceUsd || 0), 0);
        if (baseAmount <= 0) return Math.max(0, d);
        return Math.max(49, baseAmount + d);
      }

      function labelForIso(iso) {
        const hit = (BOOT.dateChips || []).find((c) => c.iso === iso);
        if (hit) return hit.label;
        const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(String(iso || ""));
        if (!m) return String(iso || "");
        const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0));
        const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        const MONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return DAYS[d.getUTCDay()] + ", " + MONS[d.getUTCMonth()] + " " + d.getUTCDate();
      }

      function buildGcalHref(total) {
        const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(String(prefDate || ""));
        const ymd = m ? (m[1] + m[2] + m[3]) : "20261214";
        const isMid = prefWin.toLowerCase().includes("mid");
        const dates = ymd + (isMid ? "T200000Z/" : "T150000Z/") + ymd + (isMid ? "T223000Z" : "T173000Z");
        return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
          encodeURIComponent("Orange Sky Detailing · " + q.serviceTitle) +
          "&dates=" + dates +
          "&details=" + encodeURIComponent("Estimate " + q.quoteNumber + " · $" + total + " due after walk-around. Call/text (480) 452-4139.");
      }

      function render() {
        const total = calcTotal();
        const totalDisp = document.getElementById("totalDisp");
        const btnApprove = document.getElementById("btnApprove");
        if (totalDisp) totalDisp.textContent = total > 0 ? "$" + total.toLocaleString() : "Free Walkthrough";
        if (btnApprove) {
          btnApprove.textContent = total > 0
            ? "Lock In My Spot · $" + total.toLocaleString()
            : "Confirm On-Site Walkthrough";
        }
        const gcal = document.getElementById("gcalLink");
        if (gcal) gcal.setAttribute("href", buildGcalHref(total));

        const addonWrap = document.getElementById("addonWrap");
        if (addonWrap && BOOT.addOns && BOOT.addOns.length) {
          addonWrap.innerHTML = BOOT.addOns.map((a) => {
            const on = selectedIds.includes(a.id);
            const save = a.priceUsd < 0;
            const val = save ? "-$" + Math.abs(a.priceUsd) : "+$" + a.priceUsd;
            return '<button type="button" class="addon-btn ' + (on ? "is-on" : "") + '" data-addon="' + a.id + '">' +
              '<span class="addon-left"><span class="chk-box">' + (on ? "&#10003;" : "") + '</span><span class="addon-lbl">' + a.label + '</span></span>' +
              '<span class="addon-val ' + (save ? "is-save" : "") + '">' + val + '</span></button>';
          }).join("");
          addonWrap.querySelectorAll("[data-addon]").forEach((btn) => {
            btn.addEventListener("click", () => {
              if (q.status === "PAID") return;
              const id = btn.getAttribute("data-addon");
              selectedIds = selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : selectedIds.concat(id);
              render();
            });
          });
        }

        const dateRow = document.getElementById("dateRow");
        if (dateRow && BOOT.dateChips) {
          dateRow.innerHTML = BOOT.dateChips.map((c) =>
            '<button type="button" class="chip-btn ' + (!showOtherDate && prefDate === c.iso ? "is-on" : "") + '" data-dt="' + c.iso + '">' + c.label + '</button>'
          ).join("") + '<button type="button" class="chip-btn ' + (showOtherDate ? "is-on" : "") + '" id="btnOtherDate">Other date</button>';

          dateRow.querySelectorAll("[data-dt]").forEach((btn) => {
            btn.addEventListener("click", () => {
              showOtherDate = false;
              prefDate = btn.getAttribute("data-dt");
              const cw = document.getElementById("customDateWrap");
              const inp = document.getElementById("prefDateInput");
              if (cw) cw.style.display = "none";
              if (inp) inp.value = prefDate;
              render();
            });
          });
          const otherBtn = document.getElementById("btnOtherDate");
          if (otherBtn) {
            otherBtn.addEventListener("click", () => {
              showOtherDate = !showOtherDate;
              const cw = document.getElementById("customDateWrap");
              if (cw) cw.style.display = showOtherDate ? "block" : "none";
              render();
            });
          }
        }

        const winRow = document.getElementById("winRow");
        if (winRow && BOOT.windows) {
          winRow.innerHTML = BOOT.windows.map((w) =>
            '<button type="button" class="chip-btn ' + (prefWin === w ? "is-on" : "") + '" data-win="' + w + '">' + w + '</button>'
          ).join("");
          winRow.querySelectorAll("[data-win]").forEach((btn) => {
            btn.addEventListener("click", () => {
              prefWin = btn.getAttribute("data-win");
              render();
            });
          });
        }
      }

      const prefInp = document.getElementById("prefDateInput");
      if (prefInp) {
        prefInp.addEventListener("change", (e) => {
          prefDate = e.target.value;
          render();
        });
      }

      const form = document.getElementById("approveForm");
      if (form) {
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const sig = (document.getElementById("sigInput")?.value || "").trim();
          const errBox = document.getElementById("errBox");
          const btnApprove = document.getElementById("btnApprove");
          if (!sig) return;
          if (errBox) errBox.style.display = "none";
          if (btnApprove) { btnApprove.disabled = true; btnApprove.textContent = "Confirming Your Spot..."; }
          const total = calcTotal();
          const chosen = (BOOT.addOns || []).filter((a) => selectedIds.includes(a.id));
          try {
            const resp = await fetch("/api/public/quote/orangesky/" + encodeURIComponent(BOOT.quoteId), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                approvedBy: sig,
                preferredDate: prefDate,
                preferredWindow: prefWin,
                selectedAddOns: chosen,
                finalAmountUsd: total,
              }),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok || !data.ok) throw new Error(data.error || "Could not confirm right now.");
            const pill = document.getElementById("statusPill");
            if (pill) { pill.textContent = "Confirmed"; pill.className = "status-tag is-ok"; }
            const title = document.getElementById("approvedTitle");
            if (title) title.textContent = "You're Locked In, " + (sig.split(" ")[0] || "there") + "!";
            const meta = document.getElementById("approvedMeta");
            if (meta) meta.textContent = labelForIso(prefDate) + " · " + prefWin + " · " + (total > 0 ? "$" + total.toLocaleString() + " · $0 due today" : "Confirmed");
            const payBtn = document.getElementById("payNowBtn");
            if (payBtn) payBtn.textContent = "Pay Online · $" + total.toLocaleString();
            const gcal = document.getElementById("gcalLink");
            if (gcal) gcal.setAttribute("href", buildGcalHref(total));
            form.style.display = "none";
            const okWrap = document.getElementById("approvedWrap");
            if (okWrap) okWrap.style.display = "flex";
            const onsiteForm = document.getElementById("onsitePayForm");
            if (onsiteForm && total > 0) onsiteForm.style.display = "flex";
          } catch (err) {
            if (errBox) { errBox.style.display = "block"; errBox.textContent = (err && err.message) || "Could not save confirmation."; }
            if (btnApprove) { btnApprove.disabled = false; render(); }
          }
        });
      }

      let tipUsd = 0;
      const tipRow = document.getElementById("tipRow");
      function refreshOnsiteTotal() {
        const due = calcTotal() + tipUsd;
        const od = document.getElementById("onsiteTotalDisp");
        const bp = document.getElementById("btnPayOnsite");
        if (od) od.textContent = "$" + due.toLocaleString();
        if (bp && !bp.disabled) bp.textContent = "Pay $" + due.toLocaleString();
      }
      if (tipRow) {
        tipRow.querySelectorAll("[data-tip]").forEach((btn) => {
          btn.addEventListener("click", () => {
            tipUsd = Number(btn.getAttribute("data-tip") || 0);
            tipRow.querySelectorAll("[data-tip]").forEach((b) => b.classList.remove("is-on"));
            btn.classList.add("is-on");
            refreshOnsiteTotal();
          });
        });
      }

      const onsiteForm = document.getElementById("onsitePayForm");
      if (onsiteForm) {
        onsiteForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const btnPay = document.getElementById("btnPayOnsite");
          const payErr = document.getElementById("payErrBox");
          const cardName = (document.getElementById("cardNameInput")?.value || "").trim();
          const cardNum = (document.getElementById("cardNumInput")?.value || "4242").trim();
          if (payErr) payErr.style.display = "none";
          if (btnPay) { btnPay.disabled = true; btnPay.textContent = "Processing Payment..."; }
          try {
            const resp = await fetch("/api/public/quote/orangesky/" + encodeURIComponent(BOOT.quoteId), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "process_onsite_payment",
                cardholderName: cardName,
                cardNumber: cardNum,
                tipUsd,
              }),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok || !data.ok) throw new Error(data.error || "Could not process onsite payment.");
            const pill = document.getElementById("statusPill");
            if (pill) { pill.textContent = "Paid"; pill.className = "status-tag is-ok"; }
            const okWrap = document.getElementById("approvedWrap");
            if (okWrap) okWrap.style.display = "none";
            onsiteForm.style.display = "none";
            const addonSec = document.getElementById("addonSection");
            if (addonSec) addonSec.style.display = "none";
            const paidWrap = document.getElementById("paidReceiptWrap");
            const paidMeta = document.getElementById("paidReceiptMeta");
            const last4 = cardNum.replace(/\D/g, "").slice(-4) || "4242";
            const paidTotal = Number((data.quote && data.quote.amountUsd) || (calcTotal() + tipUsd));
            if (paidMeta) {
              paidMeta.textContent = "$" + paidTotal.toLocaleString() + " paid · Card ending in " + last4 + ". Love how your vehicle turned out? A quick Google review helps our local crew a ton.";
            }
            if (paidWrap) paidWrap.style.display = "flex";
          } catch (err) {
            if (payErr) { payErr.style.display = "block"; payErr.textContent = (err && err.message) || "Payment failed."; }
            if (btnPay) { btnPay.disabled = false; refreshOnsiteTotal(); }
          }
        });
      }
      render();
      refreshOnsiteTotal();
    })();
  </script>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, must-revalidate");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  return res.status(200).send(html);
}
