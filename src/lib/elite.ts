// Returning-guest perks: 3 finished, paid stays, proven with a code sent to the email.
import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { and, eq, gt, lt, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, perkCodes } from "@/db/schema";
import { todayInAddis } from "./data";
import { sendPerkCode } from "./email";

const STAYS = 3;
const hmac = (s: string) => {
  const key = process.env.SESSION_SECRET;
  if (!key || key.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return createHmac("sha256", key).update(`perks|${s}`).digest("hex");
};
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const clean = (email: string) => email.trim().toLowerCase();

export async function isElite(email: string) {
  const rows = await db.select({ ref: bookings.ref, group: bookings.groupRef }).from(bookings)
    .where(and(sql`lower(${bookings.email}) = ${clean(email)}`, eq(bookings.status, "paid"), lte(bookings.checkOut, todayInAddis())));
  return new Set(rows.map((r) => r.group ?? r.ref)).size >= STAYS; // two rooms booked together count as one stay
}

// Sends nothing unless the email qualifies. At most one code a minute and five a day.
export async function requestCode(raw: string) {
  const email = clean(raw);
  if (!(await isElite(email))) return;
  const [old] = await db.select().from(perkCodes).where(eq(perkCodes.email, email));
  const now = new Date(), day = todayInAddis(), sends = old?.day === day ? old.sends : 0;
  if (sends >= 5 || (old && now.getTime() - old.sentAt.getTime() < 60_000)) return;
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const row = { email, codeHash: hmac(`${email}|${code}`), expiresAt: new Date(now.getTime() + 10 * 60_000), sentAt: now, attempts: 0, day, sends: sends + 1 };
  await db.insert(perkCodes).values(row).onConflictDoUpdate({ target: perkCodes.email, set: row });
  await sendPerkCode(email, code);
}

// Returns a 30-minute token, or null. Each code allows five tries and works once.
export async function checkCode(raw: string, code: string) {
  const email = clean(raw);
  const [row] = await db.update(perkCodes).set({ attempts: sql`${perkCodes.attempts} + 1` })
    .where(and(eq(perkCodes.email, email), lt(perkCodes.attempts, 5), gt(perkCodes.expiresAt, new Date()))).returning();
  if (!row || !same(row.codeHash, hmac(`${email}|${code}`))) return null;
  await db.update(perkCodes).set({ attempts: 5 }).where(eq(perkCodes.email, email));
  const body = `${Buffer.from(email).toString("base64url")}.${Date.now() + 30 * 60_000}`;
  return `${body}.${hmac(body)}`;
}

export function emailFromToken(token: string | null | undefined) {
  const [e, exp, sig] = (token ?? "").split(".");
  if (!sig || !same(sig, hmac(`${e}.${exp}`)) || Number(exp) < Date.now()) return null;
  return Buffer.from(e, "base64url").toString();
}
