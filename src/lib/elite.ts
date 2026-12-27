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
  if (await isElite(email)) await issueCode(email, email);
}

export async function issueCode(key: string, to: string) {
  const [old] = await db.select().from(perkCodes).where(eq(perkCodes.email, key));
  const now = new Date(), day = todayInAddis(), sends = old?.day === day ? old.sends : 0;
  if (sends >= 5 || (old && now.getTime() - old.sentAt.getTime() < 60_000)) return;
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const row = { email: key, codeHash: hmac(`${key}|${code}`), expiresAt: new Date(now.getTime() + 10 * 60_000), sentAt: now, attempts: 0, day, sends: sends + 1 };
  await db.insert(perkCodes).values(row).onConflictDoUpdate({ target: perkCodes.email, set: row });
  await sendPerkCode(to, code);
}

// Each code allows five tries and works once.
export async function useCode(key: string, code: string) {
  const [row] = await db.update(perkCodes).set({ attempts: sql`${perkCodes.attempts} + 1` })
    .where(and(eq(perkCodes.email, key), lt(perkCodes.attempts, 5), gt(perkCodes.expiresAt, new Date()))).returning();
  if (!row || !same(row.codeHash, hmac(`${key}|${code}`))) return false;
  await db.update(perkCodes).set({ attempts: 5 }).where(eq(perkCodes.email, key));
  return true;
}

// Signed, expiring value: proof that someone entered the code.
export function sign(value: string, minutes: number) {
  const body = `${Buffer.from(value).toString("base64url")}.${Date.now() + minutes * 60_000}`;
  return `${body}.${hmac(body)}`;
}

// Returns a 30-minute token, or null.
export async function checkCode(raw: string, code: string) {
  const email = clean(raw);
  return (await useCode(email, code)) ? sign(email, 30) : null;
}

export function emailFromToken(token: string | null | undefined) {
  const [e, exp, sig] = (token ?? "").split(".");
  if (!sig || !same(sig, hmac(`${e}.${exp}`)) || Number(exp) < Date.now()) return null;
  return Buffer.from(e, "base64url").toString();
}
