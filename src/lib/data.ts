import { asc, eq, sql } from "drizzle-orm";
import type { Offer } from "./offers";
import { offers, roomTypes, seasonRates, seasons } from "@/db/schema";
import type { Db } from "@/db";
import type { SeasonRate } from "./pricing";

export async function loadSeasonRates(d: Db, roomTypeId: number): Promise<SeasonRate[]> {
  const rows = await d
    .select({ kind: seasons.kind, startsOn: seasons.startsOn, endsOn: seasons.endsOn, priority: seasons.priority, rate: seasonRates.nightlyRate })
    .from(seasons)
    .innerJoin(seasonRates, eq(seasonRates.seasonId, seasons.id))
    .where(eq(seasonRates.roomTypeId, roomTypeId));
  return rows;
}

// Highest number of units taken on any single night of the stay (per-night, so sequential stays do not block each other).
export async function maxBooked(d: Db, roomTypeId: number, checkIn: string, checkOut: string) {
  const r = await d.execute(sql`
    select coalesce(max(c), 0)::int as m from (
      select n::date as night, count(b.id) as c
      from generate_series(${checkIn}::date, (${checkOut}::date - 1), interval '1 day') n
      left join bookings b on b.room_type_id = ${roomTypeId}
        and b.check_in <= n::date and b.check_out > n::date
        and (b.status in ('paid', 'review') or (b.status = 'pending' and b.hold_expires_at > now()))
      group by n
    ) t`);
  return Number((r.rows[0] as { m: number }).m);
}

export const todayInAddis = () => new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10);

export async function bookedByNight(d: Db, roomTypeId: number, from: string, to: string) {
  const r = await d.execute(sql`
    select n::date::text as d, count(b.id)::int as c
    from generate_series(${from}::date, ${to}::date, interval '1 day') n
    left join bookings b on b.room_type_id = ${roomTypeId}
      and b.check_in <= n::date and b.check_out > n::date
      and (b.status in ('paid', 'review') or (b.status = 'pending' and b.hold_expires_at > now()))
    group by n`);
  return Object.fromEntries((r.rows as { d: string; c: number }[]).map((x) => [x.d, x.c])) as Record<string, number>;
}

// Guests only see active rooms; staff screens pass all = true.
export const orderedRoomTypes = (d: Db, all = false) =>
  d.select().from(roomTypes).where(all ? undefined : eq(roomTypes.active, true)).orderBy(asc(roomTypes.sort), asc(roomTypes.id));

export const loadOffers = (d: Db): Promise<Offer[]> =>
  d.select().from(offers).where(eq(offers.active, true)).orderBy(asc(offers.sort), asc(offers.id));
