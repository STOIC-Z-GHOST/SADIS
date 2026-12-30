import "../src/lib/load-env";
import { sql } from "drizzle-orm";
import { db } from "../src/db";

// Usage: npm run db:check. Shows which database you are connected to (host only) and whether it has everything this version needs.
const NEED: Record<string, string[]> = {
  room_types: ["tier", "slug", "name", "blurb", "units", "base_rate", "breakfast_rate", "bed_choice", "sort", "active", "photo"],
  bookings: ["ref", "tx_ref", "bed_type", "breakfast", "email_sent_at", "offers", "extras", "group_ref", "cancelled_at", "credit"],
  food_orders: ["ref", "tx_ref", "room", "items", "deliver_at", "status"],
  relocations: ["ref", "status", "new_ref"],
  waitlist: ["backup_ref", "room_type_id", "status", "offered_ref"],
  guest_requests: ["ref", "kind", "detail", "at", "status"],
  offers: ["kind", "title", "percent", "min_nights", "days_ahead", "free_guests", "active"],
  perk_codes: ["email", "code_hash", "attempts", "sends"],
  seasons: ["name", "starts_on", "ends_on"], season_rates: ["nightly_rate"], staff: ["email", "password_hash"],
};
console.log("Database host:", new URL(process.env.DATABASE_URL!).hostname, "(compare with the DATABASE_URL in Vercel)");
const rows = (await db.execute(sql`select table_name, column_name from information_schema.columns where table_schema = 'public'`)).rows as { table_name: string; column_name: string }[];
const have = new Set(rows.map((r) => `${r.table_name}.${r.column_name}`));
const missing = Object.entries(NEED).flatMap(([t, cols]) => cols.filter((c) => !have.has(`${t}.${c}`)).map((c) => `${t}.${c}`));
if (missing.length) { console.log("MISSING:", missing.join(", ")); console.log("Run: npm run db:push   (against this same database)"); }
else {
  console.log("Schema is complete.");
  const n = async (t: string) => Number(((await db.execute(sql.raw(`select count(*)::int as n from ${t}`))).rows[0] as { n: number }).n);
  console.log(`rooms: ${await n("room_types")}, offers: ${await n("offers")}, seasons: ${await n("seasons")}, staff: ${await n("staff")}, bookings: ${await n("bookings")}`);
}
process.exit(0);
