const PRIMARY_ICS = "https://crm.meetbulldog.com/api/orangesky-calendar.ics";
const SECONDARY_ICS = "https://meetbulldog.com/api/orangesky-calendar.ics";

export default async function handler(req, res) {
  const host = req.headers.host || "orange-sky-detailing.vercel.app";
  const fullUrl = new URL(req.url || "/", "https://" + host);
  const qs = fullUrl.search || "";

  for (const base of [PRIMARY_ICS, SECONDARY_ICS]) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7000);
      const upstream = await fetch(base + qs, {
        method: "GET",
        headers: { Accept: "text/calendar, text/csv, */*" },
        signal: ctrl.signal,
      }).finally(() => clearTimeout(timer));

      if (upstream.ok) {
        const body = await upstream.text();
        res.setHeader(
          "Content-Type",
          upstream.headers.get("content-type") || "text/calendar; charset=utf-8"
        );
        res.setHeader(
          "Content-Disposition",
          upstream.headers.get("content-disposition") ||
            'inline; filename="orange-sky-detailing-schedule.ics"'
        );
        res.setHeader("Cache-Control", "no-store, must-revalidate");
        res.setHeader("Access-Control-Allow-Origin", "*");
        return res.status(200).send(body);
      }
    } catch {
      // Try next upstream
    }
  }

  res.setHeader("Content-Type", "text/calendar; charset=utf-8");
  res.setHeader("Content-Disposition", 'inline; filename="orange-sky-detailing-schedule.ics"');
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).send(
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Orange Sky Detailing//Connected Calendar//EN",
      "X-WR-CALNAME:Orange Sky Detailing Dispatch",
      "END:VCALENDAR",
    ].join("\r\n")
  );
}
