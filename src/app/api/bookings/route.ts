import { weekendPerks } from "@/lib/weekend";
import { fits, infoOf, splitRooms } from "@/lib/room-info";
import { NextResponse } from "next/server";
import { z } from "zod";
import { randomInt, randomUUID } from "crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, roomTypes, waitlist } from "@/db/schema";
import { clean, emailFromToken, isElite } from "@/lib/elite";
import { tierOf } from "@/lib/tier";
import { before } from "@/lib/rates";
import { quote } from "@/lib/pricing";
import { loadOffers, loadSeasonRates, maxBooked, todayInAddis } from "@/lib/data";
import { stayExtras } from "@/lib/perks";
import { initialize } from "@/lib/chapa";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Body = z.object({
  agree: z.literal(true), plan: z.enum(["flex", "nonref"]).optional(), wait: z.string().max(40).optional(), perks: z.string().max(400).optional(), crib: z.boolean().optional(),
  room: z.string(), room2: z.string().optional(), room3: z.string().optional(), connecting: z.boolean().optional(), checkIn: date, checkOut: date, guests: z.number().int().min(1).max(36), bed: z.enum(["king", "twin"]).optional(), childAges: z.array(z.number().int().min(0).max(11)).max(12).default([]),
  meals: z.boolean().optional(), inRoomBreakfast: z.boolean().optional(), airport: z.boolean().optional(), chauffeurDays: z.number().int().min(0).max(60).optional(),
  flight: z.string().max(20).optional(), arrival: z.string().max(30).optional(),
  firstName: z.string().trim().min(1).max(60), lastName: z.string().trim().min(1).max(60),
  email: z.string().email().max(120).toLowerCase(), phone: z.string().max(20).optional(), notes: z.string().max(500).optional(),
});
const HOLD_MINUTES = 30;
const ref = () => "SD-" + Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)]).join("");

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check your details" }, { status: 400 });
  const b = parsed.data;
  if (b.checkIn < todayInAddis()) return NextResponse.json({ error: "Check-in is in the past" }, { status: 400 });

  const adults = b.guests - b.childAges.length;
  if (adults < 1) return NextResponse.json({ error: "Each room needs at least one adult" }, { status: 400 });

  // Price is always computed here from the database; the browser never sends an amount.
  const slugs = [b.room, b.room2, b.room2 ? b.room3 : undefined].filter((s): s is string => !!s);

  let elite = false;
  if (b.perks) {
    const owner = emailFromToken(b.perks);
    if (!owner || owner !== clean(b.email) || !(await isElite(owner))) return NextResponse.json({ error: "Your returning-guest code has expired. Claim your perks again." }, { status: 401 });
    elite = true;
  }

  const result = await db.transaction(async (tx) => {
    const found = await tx.select().from(roomTypes).where(inArray(roomTypes.slug, slugs));
    const types = slugs.map((s) => found.find((t) => t.slug === s && t.active));
    if (types.some((t) => !t)) return { error: "Unknown room", status: 404 as const };
    const rts = types.map((t) => t!);
    const parts = splitRooms(rts.map(infoOf), adults, b.childAges);
    if (!parts) return { error: "Your group does not fit this choice. Pick a larger suite or two rooms.", status: 400 as const };
    // Lock in id order so two group bookings can never deadlock each other.
    for (const id of [...new Set(rts.map((t) => t.id))].sort((a, z) => a - z)) await tx.execute(sql`select pg_advisory_xact_lock(${id})`);
    for (const rt of rts)
      if ((await maxBooked(tx, rt.id, b.checkIn, b.checkOut)) + rts.filter((t) => t.id === rt.id).length > rt.units)
        return { error: "Those dates are no longer available", status: 409 as const };

    const rate = Number(process.env.TAX_RATE ?? 0.18), offers = await loadOffers(tx);
    // The room being waited for must be sold out, fit the group, and be more than 48 hours away.
    let wanted: typeof rts[number] | undefined;
    if (b.wait) {
      [wanted] = await tx.select().from(roomTypes).where(eq(roomTypes.slug, b.wait));
      if (!wanted?.active || b.room2 || !fits(infoOf(wanted), adults, b.childAges) || Date.now() > before(b.checkIn, 2) || (await maxBooked(tx, wanted.id, b.checkIn, b.checkOut)) < wanted.units)
        return { error: "The waitlist is not available for that room. Choose your room again.", status: 409 as const };
    }
    const price = async (nonref: boolean) => Promise.all(rts.map(async (rt, i) => quote(b.checkIn, b.checkOut, rt.baseRate, await loadSeasonRates(tx, rt.id), rate, { guests: parts[i].adults + parts[i].ages.length, breakfastRate: 0 }, { today: todayInAddis(), offers, elite, nonref })));
    let prices;
    try {
      prices = await price(b.plan === "nonref" && !b.wait);
      if (prices.some((p) => !p.nonref) && prices.some((p) => p.nonref)) prices = await price(false); // one rate per booking
    } catch (e) {
      return { error: (e as Error).message, status: 400 as const };
    }
    const x = stayExtras(rts.map((rt, i) => ({ tier: tierOf(rt), ...parts[i] })), prices[0].nights, { ...b, elite });
    const refs = rts.map(() => ref()), txRef = `sadis-${randomUUID()}`;
    const rows = await tx.insert(bookings).values(rts.map((rt, i) => {
      const sub = prices[i].subtotal + x.rooms[i].total;
      return {
        ref: refs[i], txRef: i ? `${txRef}-${"bc"[i - 1]}` : txRef, groupRef: rts.length > 1 ? refs[0] : null, roomTypeId: rt.id, checkIn: b.checkIn, checkOut: b.checkOut,
        guests: parts[i].adults + parts[i].ages.length, firstName: b.firstName, lastName: b.lastName, email: b.email, phone: b.phone, notes: b.notes,
        total: sub + Math.round(sub * prices[i].taxRate),
        extras: { policy: { plan: prices[i].nonref ? "nonref" as const : "flex" as const, holiday: prices[i].holiday, firstNight: Math.round(prices[i].lines[0].rate * (1 - (prices[i].rooms - prices[i].subtotal) / prices[i].rooms) * (1 + prices[i].taxRate)), bookedAt: new Date().toISOString() }, choices: { meals: b.meals, inRoomBreakfast: b.inRoomBreakfast, airport: b.airport, chauffeurDays: b.chauffeurDays, elite }, price: { nights: prices[i].nights, rooms: prices[i].rooms, discount: prices[i].rooms - prices[i].subtotal, tax: Math.round(sub * prices[i].taxRate) }, childAges: parts[i].ages, perks: x.rooms[i].perks, included: [...x.rooms[i].included, ...weekendPerks(b.checkIn, b.checkOut, { suite: tierOf(rt) !== "standard", elite })], lines: x.rooms[i].lines, ...(i === 0 && x.airport ? { flight: b.flight, arrival: b.arrival } : {}), ...(i === 0 && b.crib && b.childAges.some((n) => n < 2) ? { crib: true } : {}), ...(rts.length > 1 ? { partner: refs.filter((_, j) => j !== i).join(", "), connecting: b.connecting } : {}) },
        offers: prices[i].applied.length ? prices[i].applied.map((a) => a.title).join(", ") : null, bedType: rt.bedChoice ? (b.bed ?? "king") : null, breakfast: true, holdExpiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000),
      };
    })).returning();
    if (wanted) await tx.insert(waitlist).values({ backupRef: refs[0], roomTypeId: wanted.id });
    return { rows };
  });
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });

  const rows = result.rows;
  const row = rows.find((x) => x.ref === x.groupRef) ?? rows[0];
  const amount = rows.reduce((t, x) => t + x.total, 0);
  try {
    const checkoutUrl = await initialize({ amount, email: row.email, firstName: row.firstName, lastName: row.lastName, phone: row.phone ?? undefined, txRef: row.txRef, ref: row.ref });
    return NextResponse.json({ ref: row.ref, total: amount, checkoutUrl });
  } catch (e) {
    console.error(e);
    await db.update(bookings).set({ status: "cancelled" }).where(inArray(bookings.id, rows.map((x) => x.id))); // free the dates right away
    const email = /email/i.test((e as Error).message);
    return NextResponse.json({ error: email ? "Chapa did not accept this email address. Check it for typos and try again." : "Payment could not be started. Please try again." }, { status: email ? 400 : 502 });
  }
}
