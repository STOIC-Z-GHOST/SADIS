import { after, NextResponse } from "next/server";
import { z } from "zod";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { bookings, guestRequests } from "@/db/schema";
import { todayInAddis } from "@/lib/data";
import { notifyStaff } from "@/lib/email";
import { clean, issueCode, sign, useCode } from "@/lib/elite";
import { etb } from "@/lib/fmt";
import { dropWaitlist, offerFreed } from "@/lib/waitlist";
import { COOKIE, currentStay, stayPaid } from "@/lib/stay";

const who = { ref: z.string().trim().toUpperCase().max(20), email: z.string().email().max(120) };
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("send"), ...who }),
  z.object({ action: z.literal("open"), ...who, code: z.string().regex(/^\d{6}$/) }),
  z.object({ action: z.literal("flight"), flight: z.string().trim().min(2).max(20), arrival: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/) }),
  z.object({ action: z.literal("car"), when: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/), to: z.string().trim().min(2).max(120) }),
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("leave") }),
]);
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
const ok = () => NextResponse.json({ ok: true });

export async function POST(req: Request) {
  // Only our own pages may act on a signed-in stay.
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return fail("Not allowed", 403);
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Check the details and try again.");
  const b = p.data;

  if (b.action === "send" || b.action === "open") {
    const key = `stay:${b.ref}:${clean(b.email)}`;
    if (b.action === "send") {
      // Looked up after replying, so nothing reveals whether the booking exists.
      after(async () => {
        const [row] = await db.select().from(bookings).where(eq(bookings.ref, b.ref));
        if (row && clean(row.email) === clean(b.email)) await issueCode(key, clean(b.email));
      });
      return ok();
    }
    if (!(await useCode(key, b.code))) return fail("That code did not work. Check it, or ask for a new one.");
    const res = ok();
    res.cookies.set(COOKIE, sign(`stay:${b.ref}`, 60), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 3600 });
    return res;
  }
  if (b.action === "leave") { const res = ok(); res.cookies.delete(COOKIE); return res; }

  const stay = await currentStay();
  if (!stay) return fail("Please sign in again.", 401);
  if (!stay.paid) return fail("This booking is not active.", 409);
  const { ref, checkIn, checkOut } = stay.main;

  if (b.action === "cancel") {
    if (!stay.canCancel) return fail("This stay can no longer be cancelled online. Contact reservations.", 409);
    const done = await db.update(bookings).set({ status: "cancelled", cancelledAt: new Date() }).where(stayPaid(stay.ids)).returning({ id: bookings.id });
    if (!done.length) return fail("This booking is already cancelled.", 409);
    await db.update(guestRequests).set({ status: "declined" }).where(inArray(guestRequests.ref, stay.rows.map((r) => r.b.ref)));
    if (stay.refund > 0) await db.insert(guestRequests).values({ ref, kind: "refund", detail: `Cancelled by guest, refund ${etb(stay.refund)}`, at: todayInAddis() });
    await dropWaitlist(stay.rows.map((r) => r.b.ref));
    after(() => offerFreed().catch(console.error));
    await notifyStaff(stay.main.id, `Cancelled by guest, refund ${etb(stay.refund)}`);
    return ok();
  }

  const at = b.action === "car" ? b.when : b.arrival, day = at.slice(0, 10), time = at.slice(11);
  if (day < todayInAddis() || day < checkIn || day > checkOut) return fail("Choose a date within your stay.");
  if (b.action === "car") {
    if (!stay.carDays) return fail("A car is not part of this booking.", 409);
    if (time < "06:00" || time > "22:00") return fail("Cars run from 6 AM to 10 PM.");
    const days = new Set(stay.requests.filter((r) => r.kind === "car" && r.status !== "declined").map((r) => r.at.slice(0, 10)));
    if (!days.has(day) && days.size >= stay.carDays) return fail(`Your booking covers the car on ${stay.carDays} ${stay.carDays === 1 ? "day" : "days"}.`);
    if (stay.requests.filter((r) => r.kind === "car" && r.status === "new").length >= 8) return fail("Please wait for your earlier requests to be answered.");
    await db.insert(guestRequests).values({ ref, kind: "car", detail: `Car to ${b.to}`, at });
  } else {
    if (!stay.airport) return fail("Airport pickup is not part of this booking.", 409);
    // One open pickup per booking: a new one replaces it.
    await db.update(guestRequests).set({ status: "declined" }).where(inArray(guestRequests.id, stay.requests.filter((r) => r.kind === "flight").map((r) => r.id).concat(0)));
    await db.insert(guestRequests).values({ ref, kind: "flight", detail: `Flight ${b.flight} pickup`, at });
    if (stay.main.extras) await db.update(bookings).set({ extras: { ...stay.main.extras, flight: b.flight, arrival: b.arrival } }).where(eq(bookings.id, stay.main.id));
  }
  await notifyStaff(stay.main.id, b.action === "car" ? "New car request" : "Flight details added");
  return ok();
}
