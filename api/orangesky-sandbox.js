const PRIMARY_UPSTREAM = "https://crm.meetbulldog.com/api/orangesky-sandbox";
const SECONDARY_UPSTREAM = "https://meetbulldog.com/api/orangesky-sandbox";
const CRM_INGEST_URL = "https://crm.meetbulldog.com/api/leads/ingest";

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Cache-Control", "no-store, must-revalidate");
}

function resolveRequestTimezone(req, body) {
  const candidate = String(
    body?.clientTimeZone ||
      req?.headers?.["x-vercel-ip-timezone"] ||
      req?.headers?.["cf-timezone"] ||
      ""
  ).trim();
  if (candidate) return candidate;
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Local";
  } catch {
    return "Local";
  }
}

function getYmdForTimezone(tz) {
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
      return [parts[0], parts[1] - 1, parts[2]];
    }
  } catch {
    // Fallback to runtime local date
  }
  const now = new Date();
  return [now.getFullYear(), now.getMonth(), now.getDate()];
}

function buildFallbackState(tz) {
  const [y0, m0, d0] = getYmdForTimezone(tz);
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const SLOT_DEFS = [
    { time: "08:00", label: "8:00 AM - 10:30 AM", shortLabel: "8:00 AM" },
    { time: "10:30", label: "10:30 AM - 1:00 PM", shortLabel: "10:30 AM" },
    { time: "13:00", label: "1:00 PM - 3:30 PM", shortLabel: "1:00 PM" },
    { time: "15:30", label: "3:30 PM - 6:00 PM", shortLabel: "3:30 PM" },
  ];
  const days = [];
  for (let i = 0; i < 28; i += 1) {
    const dt = new Date(Date.UTC(y0, m0, d0 + i, 12, 0, 0));
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(dt.getUTCDate()).padStart(2, "0");
    const dow = dt.getUTCDay();
    const isSun = dow === 0;
    days.push({
      date: yy + "-" + mm + "-" + dd,
      dayOfWeek: dow,
      dayName: DOW[dow],
      dayNum: dt.getUTCDate(),
      monthShort: MON[dt.getUTCMonth()],
      shortLabel: DOW[dow] + ", " + MON[dt.getUTCMonth()] + " " + dt.getUTCDate(),
      isToday: i === 0,
      isSunday: isSun,
      totalCapacity: isSun ? 0 : 8,
      totalBooked: 0,
      totalOpen: isSun ? 0 : 8,
      slots: SLOT_DEFS.map((sl) => ({
        time: sl.time,
        label: sl.label,
        shortLabel: sl.shortLabel,
        capacity: isSun ? 0 : 2,
        bookedCount: 0,
        openCount: isSun ? 0 : 2,
        blocked: false,
        status: isSun ? "CLOSED" : "OPEN",
      })),
    });
  }
  return {
    pricing: {
      sizes: [
        { id: "sedan", label: "Coupe / Sedan", examples: "Porsche 911, BMW M3, Model 3, Accord", interiorBaseUsd: 249, exteriorAddOnUsd: 70 },
        { id: "suv_truck", label: "Mid-SUV / Pickup Truck", examples: "Toyota 4Runner, Ford F-150, Macan, Wrangler", interiorBaseUsd: 289, exteriorAddOnUsd: 85 },
        { id: "large_3row", label: "3-Row SUV / Heavy-Duty", examples: "Escalade, Tahoe, Rivian R1S, F-250 Crew", interiorBaseUsd: 329, exteriorAddOnUsd: 100 },
      ],
      planDiscounts: { monthly: 100, biMonthly: 80, quarterly: 60, oneTime: 0 },
      highTicket: {
        wash_clay_seal: { label: "Wash, Clay & Seal", sedan: 249, suv_truck: 289, large_3row: 329 },
        paint_correction: { label: "Paint Correction", sedan: 499, suv_truck: 599, large_3row: 699 },
        ceramic_coating: { label: "3-8 Yr Ceramic Coating", sedan: 899, suv_truck: 1099, large_3row: 1299 },
      },
      fleetDiscounts: { tier_5_14: 15, tier_15_50: 22 },
    },
    bookings: [],
    calendar: { timezone: tz || "Local", days },
  };
}

async function fetchWithTimeout(url, init, ms = 7500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === "OPTIONS") {
    return res.status(204).end();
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

  const clientTz = resolveRequestTimezone(req, parsedBody);
  const init = {
    method: req.method || "GET",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(clientTz && clientTz !== "Local" ? { "cf-timezone": clientTz } : {}),
    },
    ...(req.method === "POST" ? { body: JSON.stringify(parsedBody) } : {}),
  };

  for (const upstream of [PRIMARY_UPSTREAM, SECONDARY_UPSTREAM]) {
    try {
      const upstreamRes = await fetchWithTimeout(upstream, init, 7500);
      if (
        upstreamRes.ok ||
        upstreamRes.status === 400 ||
        upstreamRes.status === 404 ||
        upstreamRes.status === 409
      ) {
        const data = await upstreamRes.json().catch(() => null);
        if (data && typeof data === "object") {
          // Best-effort lead log for new customer bookings (auto-shielded server-side for 555/test numbers)
          if (
            req.method === "POST" &&
            upstreamRes.ok &&
            data.ok &&
            parsedBody.action === "create_booking"
          ) {
            fetch(CRM_INGEST_URL, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                eventType: "orangesky.booking",
                companyName: "Orange Sky Detailing",
                name: String(parsedBody.customerName || ""),
                phone: String(parsedBody.phone || ""),
                city: String(parsedBody.city || "Scottsdale, AZ"),
                packageName: String(data?.booking?.offerSummary || parsedBody.track || "Mobile Detail"),
                slotLabel: String(data?.booking?.slotWindow || parsedBody.slotWindow || ""),
                amountUsd: Number(data?.booking?.visitPriceUsd || 0),
                source: String(req.headers.host || "orange-sky-detailing.vercel.app"),
              }),
            }).catch(() => {});
          }
          return res.status(upstreamRes.status).json(data);
        }
      }
    } catch {
      // Try next upstream or fallback
    }
  }

  const fallback = buildFallbackState(clientTz);
  if (req.method === "POST" && parsedBody.action === "create_booking") {
    const cleanName = String(parsedBody.customerName || "Valued Customer").trim();
    return res.status(200).json({
      ok: true,
      booking: {
        id: "os_" + Date.now().toString().slice(-6),
        customerName: cleanName,
        phone: String(parsedBody.phone || ""),
        city: String(parsedBody.city || "Scottsdale, AZ"),
        vehicleLabel: String(parsedBody.vehicleMakeModel || "Vehicle"),
        offerSummary: "Mobile Detailing Reservation",
        planLabel: String(parsedBody.planKey || "Monthly Plan · $100 Off"),
        visitPriceUsd: 189,
        slotWindow: String(parsedBody.slotWindow || "Tomorrow 8:00 AM - 10:30 AM"),
        bookingDate: String(parsedBody.bookingDate || ""),
        slotTime: String(parsedBody.slotTime || "08:00"),
        assignedTech: "brian",
      },
      state: fallback,
    });
  }

  return res.status(200).json({ ok: true, state: fallback });
}
