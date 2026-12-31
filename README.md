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

## Updating an existing database (v13)
This version adds room names/descriptions/photos and an on/off switch to the database, plus an offers table. After deploying:
1. `npm run db:push`  (adds the new columns and table; it does not touch your bookings).
2. `npm run db:seed:demo` adds the three default offers if there are none yet. Or add your own in the dashboard under **Offers**.
3. Staff dashboard: **Rates & rooms** now edits names, descriptions, bed choice, photo link, visibility, and lets you add rooms or suites. **Offers** edits the offers, their numbers and wording.
4. Set `NEXT_PUBLIC_DEMO=1` to show the "Demo site for a fictional hotel" bar. Leave it empty on a real hotel site.

## If rooms or the calendar are empty
Run `npm run db:check`. It prints the database host it is connected to (compare it with `DATABASE_URL` in Vercel) and lists any missing columns or tables. Fix with `npm run db:push` against that same database. Server errors are written to the Vercel logs (Project > Logs).
