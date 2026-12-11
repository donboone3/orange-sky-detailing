function escHtml(raw) {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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

  const q = quotePayload && quotePayload.quote ? quotePayload.quote : null;
  const biz = quotePayload && quotePayload.business ? quotePayload.business : {
    businessName: "Orange Sky Detailing",
    ownerName: "Adam Schumacher",
    cityState: "Scottsdale & Phoenix Valley, AZ",
    phone: "(480) 452-4139",
  };
  const addOns = quotePayload && Array.isArray(quotePayload.availableAddOns)
    ? quotePayload.availableAddOns
    : [];
  const dates = quotePayload && Array.isArray(quotePayload.suggestedDates)
    ? quotePayload.suggestedDates
    : [];
  const paymentUrl = quotePayload && quotePayload.paymentUrl ? String(quotePayload.paymentUrl) : "";

  const bootJson = JSON.stringify({
    quoteId,
    quote: q,
    addOns,
    dates,
    paymentUrl,
    isPayFocus,
  })
    .replace(/</g, "\u003c")
    .replace(/>/g, "\u003e");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <meta name="robots" content="noindex, nofollow"/>
  <title>${q ? escHtml(q.quoteNumber + " · Written Estimate | Orange Sky Detailing") : "Written Estimate | Orange Sky Detailing"}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet"/>
  <style>
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    html,body{width:100%;max-width:100%;overflow-x:clip;background:#0D0B09;color:#FAF6F0;font-family:'Plus Jakarta Sans',system-ui,sans-serif;-webkit-font-smoothing:antialiased;line-height:1.5;font-variant-numeric:tabular-nums}
    h1,h2{font-family:'Fraunces',Georgia,serif;letter-spacing:-0.025em}
    a{color:inherit;text-decoration:none}
    button,input{font:inherit}
    .hdr{background:#16110D;border-bottom:1px solid rgba(255,255,255,.14);padding:14px 18px}
    .hdr-in{max-width:820px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px}
    .hdr img{height:38px;width:auto}
    .hdr-acts{display:flex;gap:8px;align-items:center}
    .btn-ghost{min-height:44px;padding:0 14px;border-radius:10px;border:1px solid rgba(255,255,255,.24);background:#0D0B09;color:#FAF6F0;font-size:13px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}
    .wrap{max-width:820px;margin:0 auto;padding:24px 16px 64px;display:flex;flex-direction:column;gap:18px}
    .card{border-radius:18px;background:#16110D;border:1px solid rgba(255,255,255,.14);padding:22px}
    @media(min-width:640px){.card{padding:28px}}
    .top-split{display:flex;flex-direction:column;gap:14px;padding-bottom:18px;border-bottom:1px solid rgba(255,255,255,.12)}
    @media(min-width:620px){.top-split{flex-direction:row;align-items:flex-start;justify-content:space-between}}
    .kicker{font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#FF8B4D}
    h1{font-size:clamp(24px,4vw,34px);line-height:1.1;margin-top:4px}
    .badge{display:inline-block;padding:5px 10px;border-radius:8px;font-size:12px;font-weight:800;background:#F06923;color:#16100B}
    .badge-wait{background:#0D0B09;color:#FF8B4D;border:1px solid rgba(255,139,77,.5)}
    .price-big{font-family:'Fraunces',Georgia,serif;font-size:36px;font-weight:700;color:#FFFFFF;margin-top:8px}
    .addons{margin-top:20px;display:flex;flex-direction:column;gap:10px}
    .addon-btn{width:100%;min-height:54px;padding:12px 14px;border-radius:12px;border:1.5px solid rgba(255,255,255,.16);background:#0D0B09;color:#FAF6F0;display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;cursor:pointer}
    .addon-btn.is-on{border-color:#F06923;background:#24170E}
    .addon-btn span{font-size:14px;font-weight:700}
    .addon-btn b{font-size:14px;font-weight:800;color:#FF8B4D;white-space:nowrap}
    .sign-box{margin-top:20px;border-radius:16px;background:#FAF6F0;color:#16100B;padding:22px;display:flex;flex-direction:column;gap:14px}
    .date-row{display:flex;flex-wrap:wrap;gap:8px}
    .date-btn{min-height:44px;padding:0 14px;border-radius:10px;border:1px solid #C8B9AA;background:#FFFFFF;color:#16100B;font-size:13px;font-weight:700;cursor:pointer}
    .date-btn.is-on{background:#16100B;color:#FFFFFF;border-color:#16100B}
    input[type="text"],input[type="date"]{width:100%;min-height:48px;padding:10px 14px;border-radius:10px;border:1.5px solid #8D7D6F;background:#FFFFFF;color:#16100B;font-size:16px}
    .btn-primary{width:100%;min-height:52px;padding:12px 18px;border-radius:12px;border:0;background:#F06923;color:#16100B;font-size:15px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px}
    .btn-primary:hover{background:#DC5A16}
    .ok-card{margin-top:20px;border-radius:16px;background:#FAF6F0;color:#16100B;padding:22px;display:flex;flex-direction:column;gap:12px}
    .err{padding:10px 12px;border-radius:10px;background:#FEE2E2;color:#991B1B;border:1px solid #DC2626;font-size:13px;font-weight:700;display:none}
    .cta-row{display:flex;flex-wrap:wrap;gap:10px}
    .btn-dark{min-height:46px;padding:0 16px;border-radius:10px;background:#16100B;color:#FFFFFF;font-size:13px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}
    button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid #F06923;outline-offset:2px}
  </style>
</head>
<body>
  <header class="hdr">
    <div class="hdr-in">
      <a href="/"><img src="/images/contractors/orange-sky-detailing/fast/logo_trimmed.webp" alt="Orange Sky Detailing" height="38"/></a>
      <div class="hdr-acts">
        <a href="tel:+14804524139" class="btn-ghost">Call (480) 452-4139</a>
      </div>
    </div>
  </header>
  <main class="wrap">
    ${!q ? `
      <section class="card">
        <div class="kicker">Written Estimate</div>
        <h1>Estimate Not Found</h1>
        <p style="margin-top:10px;color:#C9BCB0;font-size:15px;">We could not find quote <strong>${escHtml(quoteId)}</strong>. Call or text Adam at (480) 452-4139 or book a new slot online.</p>
        <div style="margin-top:16px;"><a href="/" class="btn-primary" style="width:auto;padding:0 20px;">Go to Orange Sky Homepage</a></div>
      </section>
    ` : `
      <section class="card">
        <div class="top-split">
          <div>
            <div class="kicker">Written Proposal &middot; ${escHtml(q.quoteNumber)}</div>
            <h1>Prepared for ${escHtml(q.customerName)}</h1>
            <p style="margin-top:8px;font-size:15px;color:#FAF6F0;font-weight:600;">${escHtml(q.serviceTitle)}</p>
            ${q.notes ? '<p style="margin-top:4px;font-size:13px;color:#C9BCB0;">' + escHtml(q.notes) + '</p>' : ''}
          </div>
          <div style="text-align:left;">
            <span class="badge ${q.status === 'PAID' || q.status === 'APPROVED' ? '' : 'badge-wait'}" id="statusPill">
              ${q.status === 'PAID' ? 'Paid in Full' : q.status === 'APPROVED' ? 'Approved & Scheduled' : 'Awaiting Approval'}
            </span>
            <div class="price-big" id="totalDisp">$${Number(q.amountUsd || 0).toLocaleString()}</div>
            <div style="font-size:12px;color:#C9BCB0;">${Number(q.depositUsd || 0) > 0 ? '$' + Number(q.depositUsd).toLocaleString() + ' deposit · balance after walk-around' : '$0 deposit upfront · pay after final walk-around'}</div>
          </div>
        </div>

        <div class="addons" id="addonWrap"></div>

        <div id="approvedWrap" class="ok-card" style="display:${q.status === 'APPROVED' || q.status === 'PAID' ? 'flex' : 'none'};">
          <h2 style="font-size:22px;">Estimate Approved &amp; Locked In</h2>
          <p id="approvedMeta" style="font-size:14px;color:#3F3F46;">
            Signed by ${escHtml(q.approvedBy || q.customerName)} · Total: $${Number(q.amountUsd || 0).toLocaleString()}
          </p>
          <p style="font-size:14px;color:#27272A;">${escHtml(biz.ownerName)} and the Orange Sky mobile crew have your approval on file. Tap below to pay online when ready or confirm by text.</p>
          <div class="cta-row">
            ${paymentUrl && q.status !== 'PAID' ? '<a href="' + escHtml(paymentUrl) + '" target="_blank" rel="noreferrer" class="btn-primary" style="width:auto;padding:0 20px;" id="payNowBtn">Pay Online ($' + Number(q.amountUsd || 0).toLocaleString() + ')</a>' : ''}
            <a href="sms:+14804524139?&body=${encodeURIComponent('Hi Adam, checking in on Quote ' + q.quoteNumber + ' ($' + Number(q.amountUsd || 0) + ')!')}" class="btn-dark">Text Adam</a>
            <a href="/" class="btn-dark">Visit Website</a>
          </div>
        </div>

        <form id="approveForm" class="sign-box" style="display:${q.status === 'APPROVED' || q.status === 'PAID' ? 'none' : 'flex'};">
          <h2 style="font-size:22px;">Approve &amp; Lock In Your Appointment</h2>
          <div class="err" id="errBox" role="alert"></div>
          <div>
            <div style="font-size:12px;font-weight:800;margin-bottom:6px;">Preferred Service Date</div>
            <div class="date-row" id="dateRow"></div>
            <input type="date" id="prefDateInput" style="margin-top:8px;" value="${escHtml(q.preferredDate || dates[0] || '')}"/>
          </div>
          <div>
            <label for="sigInput" style="display:block;font-size:12px;font-weight:800;margin-bottom:6px;">Digital Approval Signature (Full Name) *</label>
            <input type="text" id="sigInput" required value="${escHtml(String(q.customerName || '').replace(/\s*\(.*?\)\s*/g, '').trim())}" placeholder="Type your full name to approve"/>
          </div>
          <button type="submit" class="btn-primary" id="btnApprove">Approve Estimate ($${Number(q.amountUsd || 0).toLocaleString()}) &amp; Lock Spot</button>
          ${paymentUrl ? '<a href="' + escHtml(paymentUrl) + '" target="_blank" rel="noreferrer" class="btn-dark" style="width:100%;">Or Pay Directly Online</a>' : ''}
        </form>
      </section>
    `}
  </main>
  <script>
    (function () {
      const BOOT = ${bootJson};
      if (!BOOT.quote) return;
      const q = BOOT.quote;
      let selectedIds = Array.isArray(q.selectedAddOns) ? q.selectedAddOns.map((a) => a.id) : [];
      const prevDelta = Array.isArray(q.selectedAddOns) && q.approvedAt ? q.selectedAddOns.reduce((s, a) => s + Number(a.priceUsd || 0), 0) : 0;
      const baseAmount = Math.max(49, Number(q.amountUsd || 0) - prevDelta);
      let prefDate = q.preferredDate || (BOOT.dates && BOOT.dates[0]) || "";

      function calcTotal() {
        const d = (BOOT.addOns || []).filter((a) => selectedIds.includes(a.id)).reduce((s, a) => s + Number(a.priceUsd || 0), 0);
        return Math.max(49, baseAmount + d);
      }

      function render() {
        const total = calcTotal();
        const totalDisp = document.getElementById("totalDisp");
        const btnApprove = document.getElementById("btnApprove");
        if (totalDisp) totalDisp.textContent = "$" + total.toLocaleString();
        if (btnApprove) btnApprove.textContent = "Approve Estimate ($" + total.toLocaleString() + ") & Lock Spot";

        const addonWrap = document.getElementById("addonWrap");
        if (addonWrap && BOOT.addOns && BOOT.addOns.length) {
          addonWrap.innerHTML = '<div style="font-size:13px;font-weight:800;color:#FAF6F0;">Customize Your Visit (Optional Upgrades &amp; Plan Savings)</div>' +
            BOOT.addOns.map((a) => {
              const on = selectedIds.includes(a.id);
              const val = a.priceUsd < 0 ? "-$" + Math.abs(a.priceUsd) : "+$" + a.priceUsd;
              return '<button type="button" class="addon-btn ' + (on ? "is-on" : "") + '" data-addon="' + a.id + '"><span>' + a.label + '</span><b>' + val + '</b></button>';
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
        if (dateRow && BOOT.dates) {
          dateRow.innerHTML = BOOT.dates.map((dt) =>
            '<button type="button" class="date-btn ' + (prefDate === dt ? "is-on" : "") + '" data-dt="' + dt + '">' + dt + '</button>'
          ).join("");
          dateRow.querySelectorAll("[data-dt]").forEach((btn) => {
            btn.addEventListener("click", () => {
              prefDate = btn.getAttribute("data-dt");
              const inp = document.getElementById("prefDateInput");
              if (inp) inp.value = prefDate;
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
          if (btnApprove) { btnApprove.disabled = true; btnApprove.textContent = "Approving Estimate..."; }
          const total = calcTotal();
          const chosen = (BOOT.addOns || []).filter((a) => selectedIds.includes(a.id));
          try {
            const resp = await fetch("/api/public/quote/orangesky/" + encodeURIComponent(BOOT.quoteId), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                approvedBy: sig,
                preferredDate: prefDate,
                selectedAddOns: chosen,
                finalAmountUsd: total,
              }),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok || !data.ok) throw new Error(data.error || "Could not submit approval.");
            const pill = document.getElementById("statusPill");
            if (pill) { pill.textContent = "Approved & Scheduled"; pill.className = "badge"; }
            const meta = document.getElementById("approvedMeta");
            if (meta) meta.textContent = "Signed by " + sig + " · Total: $" + total.toLocaleString();
            const payBtn = document.getElementById("payNowBtn");
            if (payBtn) payBtn.textContent = "Pay Online ($" + total.toLocaleString() + ")";
            form.style.display = "none";
            const okWrap = document.getElementById("approvedWrap");
            if (okWrap) okWrap.style.display = "flex";
          } catch (err) {
            if (errBox) { errBox.style.display = "block"; errBox.textContent = (err && err.message) || "Could not save approval."; }
            if (btnApprove) { btnApprove.disabled = false; render(); }
          }
        });
      }
      render();
    })();
  </script>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, must-revalidate");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  return res.status(200).send(html);
}
