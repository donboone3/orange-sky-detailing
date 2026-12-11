function escHtml(raw) {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripDashes(raw) {
  return String(raw ?? "")
    .replace(/[\u2013\u2014]/g, " - ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const OPEN_WINDOWS = [
  "Tomorrow morning (8:00 AM - 10:00 AM)",
  "Tomorrow afternoon (12:30 PM - 2:30 PM)",
  "Thursday morning (9:00 AM - 11:00 AM)",
  "Friday morning (8:00 AM - 10:00 AM)",
  "Saturday morning (8:30 AM - 10:30 AM)",
  "Next Tuesday morning (8:30 AM - 10:30 AM)",
];

export default async function handler(req, res) {
  const host = req.headers.host || "orange-sky-detailing.vercel.app";
  const url = new URL(req.url || "/plan", "https://" + host);
  const sp = url.searchParams;
  const bookingId = stripDashes(sp.get("id") || "os_member");
  const rawName = stripDashes(sp.get("name") || sp.get("customer") || "Valued Member").replace(
    /^\[SANDBOX\]\s*/i,
    ""
  );
  const vehicle = stripDashes(sp.get("vehicle") || "Mid-SUV / Pickup Truck");
  const slot = stripDashes(sp.get("slot") || "Thursday morning (9:00 AM - 11:00 AM)");
  const plan = stripDashes(sp.get("plan") || "Monthly Upkeep Plan ($100 Off/Visit)");
  const price = Math.max(99, Number(sp.get("price") || 189));
  const hasExterior = sp.get("ext") === "1";

  const stateJson = JSON.stringify({
    bookingId,
    name: rawName,
    vehicle,
    slot,
    plan,
    price,
    hasExterior,
  })
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e");

  const optionsHtml = Array.from(new Set([slot, ...OPEN_WINDOWS]))
    .map(
      (w) =>
        '<option value="' + escHtml(w) + '"' + (w === slot ? " selected" : "") + ">" + escHtml(w) + "</option>"
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <meta name="robots" content="noindex, nofollow"/>
  <link rel="icon" type="image/webp" href="/images/contractors/orange-sky-detailing/fast/logo_trimmed.webp"/>
  <title>Manage My Monthly Upkeep Plan | Orange Sky Detailing</title>
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet"/>
  <style>
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    html,body{width:100%;max-width:100%;overflow-x:clip;background:#FAF7F2;color:#16100B;font-family:'Plus Jakarta Sans',system-ui,sans-serif;-webkit-font-smoothing:antialiased;line-height:1.5;font-variant-numeric:tabular-nums}
    h1,h2{font-family:'Plus Jakarta Sans',system-ui,sans-serif;letter-spacing:-0.025em;font-weight:800}
    a{color:inherit;text-decoration:none}
    button,select{font:inherit}
    .hdr{background:#1B120E;color:#FFFFFF;padding:14px 18px}
    .hdr-in{max-width:840px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px}
    .hdr img{height:36px;width:auto}
    .hdr-tel{min-height:44px;padding:0 14px;border-radius:8px;border:1px solid rgba(255,255,255,.25);color:#FFFFFF;font-size:13px;font-weight:700;display:inline-flex;align-items:center}
    .wrap{max-width:840px;margin:0 auto;padding:28px 18px 64px}
    .kicker{font-size:12px;font-weight:800;letter-spacing:0.13em;text-transform:uppercase;color:#B44300}
    h1{margin-top:6px;font-size:clamp(28px,4.5vw,42px);line-height:1.08;color:#1F1713}
    .lead{margin-top:8px;font-size:15px;color:#4E4037}
    .card{margin-top:22px;padding:22px;border-radius:14px;background:#FFFFFF;border:1px solid #E4DAD0;box-shadow:0 10px 28px rgba(31,23,19,.05)}
    @media(min-width:640px){.card{padding:28px}}
    .sum-grid{display:grid;grid-template-columns:1fr;gap:12px;padding-bottom:18px;border-bottom:1px solid #ECE3DA}
    @media(min-width:580px){.sum-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
    .sum-item small{display:block;font-size:11px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#6E5C50}
    .sum-item b{display:block;margin-top:3px;font-size:17px;color:#1F1713}
    .ctrl{margin-top:20px;display:flex;flex-direction:column;gap:16px}
    label{display:block;font-size:13px;font-weight:800;color:#1F1713;margin-bottom:6px}
    select{width:100%;min-height:48px;padding:10px 14px;border-radius:8px;border:1.5px solid #C8B9AA;background:#FAF7F2;color:#1F1713;font-size:15px;font-weight:600}
    .ext-row{padding:14px 16px;border-radius:10px;background:#FAF7F2;border:1px solid #E2D6CA;display:flex;align-items:center;justify-content:space-between;gap:12px}
    .ext-row span{font-size:14px;font-weight:700;color:#1F1713}
    .ext-row small{display:block;font-size:12px;font-weight:500;color:#5D4D42}
    .ext-chk{width:22px;height:22px;accent-color:#D95616;cursor:pointer;flex-shrink:0}
    .btn-save{min-height:50px;padding:13px 20px;border-radius:8px;border:0;background:#B44300;color:#FFFFFF;font-size:15px;font-weight:800;cursor:pointer}
    .btn-save:hover{background:#963700}
    .ok-msg{display:none;padding:12px 14px;border-radius:8px;background:#ECFDF5;border:1px solid #10B981;color:#065F46;font-size:14px;font-weight:700}
    .ref-card{margin-top:18px;padding:20px 22px;border-radius:14px;background:#1F1713;color:#FFFFFF;display:flex;flex-direction:column;gap:12px}
    @media(min-width:620px){.ref-card{flex-direction:row;align-items:center;justify-content:space-between}}
    .ref-card h2{font-size:20px;color:#FFFFFF}
    .ref-card p{font-size:13px;color:#E5D9CE;max-width:460px}
    .btn-ref{min-height:46px;padding:0 18px;border-radius:8px;border:0;background:#FF6B1A;color:#0D0D0D;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap}
    .back-lnk{display:inline-flex;align-items:center;min-height:44px;margin-top:16px;font-size:14px;font-weight:700;color:#B44300;text-decoration:underline}
    button:focus-visible,a:focus-visible,select:focus-visible{outline:2px solid #B44300;outline-offset:2px}
  </style>
</head>
<body>
  <header class="hdr">
    <div class="hdr-in">
      <a href="/" aria-label="Orange Sky Detailing" style="min-height:44px;display:inline-flex;align-items:center">
        <img src="/images/contractors/orange-sky-detailing/fast/logo_trimmed.webp" alt="Orange Sky Detailing" width="164" height="36"/>
      </a>
      <a href="tel:+14804524139" class="hdr-tel">(480) 452-4139</a>
    </div>
  </header>
  <main class="wrap">
    <div class="kicker">NO-CONTRACT MONTHLY UPKEEP PLAN</div>
    <h1>Hi ${escHtml(rawName.split(" ")[0] || "there")}, manage your driveway visits.</h1>
    <p class="lead">Move your next window, add an exterior hand wash, or skip a month anytime with zero fees.</p>
    <section class="card">
      <div class="sum-grid">
        <div class="sum-item"><small>Vehicle</small><b>${escHtml(vehicle)}</b></div>
        <div class="sum-item"><small>Active Plan</small><b>${escHtml(plan)}</b></div>
        <div class="sum-item"><small>Visit Total ($0 Due Now)</small><b id="dispPrice">$${price} / visit</b></div>
      </div>
      <div class="ctrl">
        <div><label for="selSlot">Next Driveway Arrival Window</label><select id="selSlot">${optionsHtml}</select></div>
        <label class="ext-row" for="chkExt">
          <div>
            <span>Include Exterior Spot-Free Hand Wash &amp; Wax (+$85)</span>
            <small>100 gallons of deionized water &amp; quiet power onboard our van</small>
          </div>
          <input type="checkbox" id="chkExt" class="ext-chk"${hasExterior ? " checked" : ""}/>
        </label>
        <button type="button" class="btn-save" id="btnSavePlan">Save My Next Visit Preferences</button>
        <div class="ok-msg" id="saveMsg" role="status"></div>
      </div>
    </section>
    <section class="ref-card">
      <div>
        <h2>Give a Neighbor $25 Off, Get $25 Off</h2>
        <p>Share your Scottsdale &amp; East Valley driveway link with a neighbor or spouse. When they book their first detail, you both save $25.</p>
      </div>
      <button type="button" class="btn-ref" id="btnCopyRef">Copy $25 Neighbor Link</button>
    </section>
    <a href="/" class="back-lnk">Back to Orange Sky Detailing homepage</a>
  </main>
  <script>
    const ST = ${stateJson};
    const chkExt = document.getElementById("chkExt");
    const dispPrice = document.getElementById("dispPrice");
    const baseWithoutExt = ST.hasExterior ? Math.max(149, ST.price - 85) : ST.price;
    chkExt.addEventListener("change", () => {
      const nextP = chkExt.checked ? baseWithoutExt + 85 : baseWithoutExt;
      dispPrice.textContent = "$" + nextP + " / visit";
    });
    fetch("/api/orangesky-sandbox").then((r) => r.json()).then((d) => {
      if (d && d.state && d.state.calendar && Array.isArray(d.state.calendar.days)) {
        const sel = document.getElementById("selSlot");
        const opts = [];
        d.state.calendar.days.slice(0, 14).forEach((day) => {
          if (day.isSunday) return;
          (day.slots || []).forEach((s) => {
            if (s.openCount > 0) {
              const win = day.shortLabel + " · " + s.label;
              opts.push('<option value="' + win + '" data-date="' + day.date + '" data-time="' + s.time + '"' + (win === ST.slot ? " selected" : "") + ">" + win + "</option>");
            }
          });
        });
        if (opts.length > 0 && sel) sel.innerHTML = opts.join("");
      }
    }).catch(() => {});
    document.getElementById("btnSavePlan").addEventListener("click", async () => {
      const btn = document.getElementById("btnSavePlan");
      const msg = document.getElementById("saveMsg");
      const sel = document.getElementById("selSlot");
      const slotWindow = sel.value;
      const opt = sel.selectedOptions && sel.selectedOptions[0];
      btn.disabled = true;
      btn.textContent = "Updating Crew Calendar...";
      const res = await fetch("/api/orangesky-sandbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_member_booking",
          bookingId: ST.bookingId,
          customerName: ST.name,
          bookingDate: (opt && opt.dataset && opt.dataset.date) || undefined,
          slotTime: (opt && opt.dataset && opt.dataset.time) || undefined,
          slotWindow,
          addExterior: chkExt.checked,
        }),
      }).then((r) => r.json()).catch(() => ({ ok: false }));
      btn.disabled = false;
      btn.textContent = "Save My Next Visit Preferences";
      msg.style.display = "block";
      msg.textContent = res.ok
        ? "Updated! Adam & Brian's schedule now holds " + slotWindow + " for your " + ST.vehicle + "."
        : "Saved locally. Call or text (480) 452-4139 anytime for same-day changes.";
    });
    document.getElementById("btnCopyRef").addEventListener("click", async () => {
      const btn = document.getElementById("btnCopyRef");
      const refUrl = window.location.origin + "/?ref=" + encodeURIComponent(ST.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
      try {
        await navigator.clipboard.writeText(refUrl);
        btn.textContent = "Copied $25 Referral Link!";
      } catch {
        btn.textContent = refUrl;
      }
      setTimeout(() => { btn.textContent = "Copy $25 Neighbor Link"; }, 3000);
    });
  </script>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, must-revalidate");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  return res.status(200).send(html);
}
