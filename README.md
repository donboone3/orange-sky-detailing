# Orange Sky Detailing

Standalone production website and live 2-van booking calendar for **Orange Sky Detailing** (Scottsdale, Paradise Valley, Phoenix & East Valley, AZ).

## Live Platform Architecture
- `/` (`index.html`): High-converting mobile detailing homepage with live vehicle-size pricing, $100-off Monthly Plan calculator, and simplified Mon-Sat driveway booking calendar.
- `/ceramic` (`ceramic.html`): Paint Correction & 3-to-8 Year Ceramic Coating ("The Stack") interactive calculator and reservation flow.
- `/plan` & `/orangesky-plan` (`api/plan.js`): Customer self-serve visit rescheduling & exterior wash toggle.
- `/api/orangesky-sandbox` (`api/orangesky-sandbox.js`): Real-time 2-van dispatch calendar, vehicle pricing sync, and instant CRM lead bridge connected to `https://crm.meetbulldog.com/portal/orangesky`.
- `/api/orangesky-calendar.ics` (`api/calendar-ics.js`): Google, Apple, Outlook, and Jobber calendar invite feed.

## Domain Purchase & Cutover (`orangeskydetailing.com`)
1. Attach `orangeskydetailing.com` and `www.orangeskydetailing.com` inside this Vercel project under **Settings -> Domains**.
2. Update DNS at registrar:
   - `A` record `@` -> `76.76.21.21`
   - `CNAME` record `www` -> `cname.vercel-dns.com`
3. Old GoHighLevel slugs (`/home-9151*`, `/calendar-6564*`) 301-redirect automatically via `vercel.json`, and `orangeskydetailing.com` indexes cleanly for Google while `.vercel.app` stays `noindex`.
