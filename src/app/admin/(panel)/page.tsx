import { extrasText } from "@/lib/perks";
import { and, desc, eq, gt, inArray, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, roomTypes } from "@/db/schema";
import { todayInAddis } from "@/lib/data";
import Table, { type Row } from "./Table";

export const dynamic = "force-dynamic";

export default async function Reservations() {
  const today = todayInAddis();
  const rows = await db.select({ b: bookings, room: roomTypes.name }).from(bookings).innerJoin(roomTypes, eq(roomTypes.id, bookings.roomTypeId)).where(ne(bookings.status, "cancelled")).orderBy(desc(bookings.createdAt)).limit(300);
  const count = async (where: ReturnType<typeof and>) => Number((await db.select({ n: sql<number>`count(*)::int` }).from(bookings).where(where))[0].n);
  const live = inArray(bookings.status, ["paid", "review"]);
  const [arrivals, departures, inHouse, review] = await Promise.all([
    count(and(eq(bookings.checkIn, today), live)), count(and(eq(bookings.checkOut, today), live)),
    count(and(lte(bookings.checkIn, today), gt(bookings.checkOut, today), live)), count(eq(bookings.status, "review")),
  ]);
  const totalUnits = Number((await db.select({ n: sql<number>`coalesce(sum(units),0)::int` }).from(roomTypes))[0].n);
  const data: Row[] = rows.map(({ b, room }) => ({
    id: b.id, ref: b.ref, name: `${b.firstName} ${b.lastName}`, email: b.email, phone: b.phone, room, checkIn: b.checkIn, checkOut: b.checkOut,
    guests: b.guests, bed: b.bedType, breakfast: b.breakfast, total: b.total, status: b.status, notes: b.notes, emailed: !!b.emailSentAt, offers: b.offers, extras: extrasText(b.extras),
  }));
  const tiles: [string, string | number][] = [["ARRIVALS TODAY", arrivals], ["DEPARTURES TODAY", departures], ["ROOMS OCCUPIED TONIGHT", totalUnits ? `${inHouse} of ${totalUnits}` : inHouse], ["NEED REVIEW", review]];
  return (
    <>
      <h1>Reservations</h1>
      <div className="tiles">{tiles.map(([t, v]) => <div className="tile" key={t}><span className="w">{t}</span><div>{v}</div></div>)}</div>
      <Table rows={data} />
    </>
  );
}
