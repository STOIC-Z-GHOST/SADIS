# Sadis Hotel

Next.js + Drizzle + Neon + Chapa. This drop = booking core (pricing, availability, Chapa checkout, webhook). Pages: /rooms (dates), /rooms/select (room, bed, breakfast), /checkout, /booking/[ref]. Staff dashboard comes next.

1. `npm i`, copy `.env.example` to `.env.local` and fill it in (Chapa test key first).
2. Edit `scripts/seed.ts` with real room counts (47 in total), low-season rates and breakfast price, then `npm run db:push && npm run db:seed`. To try the site first with made-up numbers (47 rooms, sample rates, Genna and Timket peaks), run `npm run db:push && npm run db:seed:demo` instead, then replace the numbers in the dashboard when you have real ones.
3. Set `SESSION_SECRET` (32+ random characters), then create your login: `npm run staff:add -- you@example.com "a password of 12+ characters"`. Staff sign in at `/admin` (reservations, rates, rooms, seasons).
4. In the Chapa dashboard set the webhook URL to `https://YOUR_DOMAIN/api/chapa/webhook` (and put its secret hash in `CHAPA_WEBHOOK_SECRET`).
5. Emails: create a free Resend account, verify your sending domain, then set `RESEND_API_KEY` and `EMAIL_FROM` (and optionally `STAFF_NOTIFY_EMAIL`, `HOTEL_PHONE`, `HOTEL_EMAIL`, `CHECKIN_TIME`, `CHECKOUT_TIME`). Guests get a confirmation when payment is confirmed; staff can resend from the dashboard.
6. Photos in `public/photos` are stock images: replace them with the hotel's own before launch.
7. `npm test` checks the seasonal pricing; `npm run typecheck` checks types.

Endpoints: `GET /api/quote?room=deluxe&in=2027-01-24&out=2027-01-27`, `POST /api/bookings` (returns `checkoutUrl`), `POST /api/chapa/webhook`.
Rule: the server computes every price and always re-verifies with Chapa before marking a booking paid. Unpaid holds last 30 minutes.
# SADIS
