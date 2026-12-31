import { NextResponse } from "next/server";
import { z } from "zod";
import { asc, eq, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { roomTypes, seasonRates, seasons } from "@/db/schema";
import { tierOf } from "@/lib/tier";
import { infoOf } from "@/lib/room-info";
import { guard } from "@/lib/auth";

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const rooms = await db.select().from(roomTypes).orderBy(asc(roomTypes.sort), asc(roomTypes.id));
  const ss = await db.select().from(seasons).orderBy(asc(seasons.startsOn));
  const rs = await db.select().from(seasonRates);
  return NextResponse.json({
    rooms: rooms.map((r) => ({ id: r.id, name: r.name, blurb: r.blurb, bedChoice: r.bedChoice, photo: r.photo ?? "", active: r.active, units: r.units, baseRate: r.baseRate, breakfastRate: r.breakfastRate, tier: tierOf(r), size: infoOf(r).size, maxAdults: infoOf(r).maxAdults, maxChildren: infoOf(r).maxChildren, maxGuests: infoOf(r).max, features: infoOf(r).features })),
    seasons: ss.map((s) => ({ id: s.id, name: s.name, startsOn: s.startsOn, endsOn: s.endsOn, rates: Object.fromEntries(rs.filter((r) => r.seasonId === s.id).map((r) => [r.roomTypeId, r.nightlyRate])) })),
  });
}

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const photo = z.string().trim().max(300).refine((v) => v === "" || v.startsWith("/") || v.startsWith("https://"), "A photo link must start with / or https://");
const Body = z.object({
  rooms: z.array(z.object({
    id: z.number().int().optional(), name: z.string().trim().min(1, "Every room needs a name").max(60), blurb: z.string().trim().max(200), bedChoice: z.boolean(), photo, tier: z.enum(["standard", "suite", "top"]), active: z.boolean(),
    units: z.number().int().min(0).max(500), baseRate: z.number().int().min(1, "Every room needs a low-season rate").max(10_000_000), breakfastRate: z.number().int().min(0).max(1_000_000),
    size: z.number().int().min(0).max(2000), maxAdults: z.number().int().min(1, "Each room needs at least 1 adult").max(8), maxChildren: z.number().int().min(0).max(5), maxGuests: z.number().int().min(1).max(8, "A room can take up to 8 guests"),
    features: z.array(z.string().trim().min(1).max(40)).max(20),
  }).refine((r) => r.maxGuests >= r.maxAdults, { message: "Max guests cannot be lower than max adults" })).max(40),
  seasons: z.array(z.object({
    id: z.number().int().optional(), name: z.string().trim().min(1, "Every season needs a name").max(60), startsOn: date, endsOn: date,
    rates: z.record(z.string(), z.number().int().min(1).max(10_000_000)),
  }).refine((s) => s.endsOn >= s.startsOn, { message: "A season must end on or after its start date" })),
});

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "room";

// Saves the whole pricing screen at once. Rooms can be added and hidden but never deleted, because bookings point at them.
export async function PUT(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Please check the numbers" }, { status: 400 });
  const { rooms, seasons: list } = p.data;
  await db.transaction(async (tx) => {
    const existing = await tx.select({ id: roomTypes.id, slug: roomTypes.slug, sort: roomTypes.sort }).from(roomTypes);
    const taken = new Set(existing.map((r) => r.slug));
    let sort = Math.max(-1, ...existing.map((r) => r.sort));
    for (const r of rooms) {
      const vals = { name: r.name, blurb: r.blurb, bedChoice: r.bedChoice, photo: r.photo || null, active: r.active, units: r.units, baseRate: r.baseRate, breakfastRate: r.breakfastRate, tier: r.tier, size: r.size, maxAdults: r.maxAdults, maxChildren: r.maxChildren, maxGuests: r.maxGuests, features: r.features };
      if (r.id && existing.some((e) => e.id === r.id)) { await tx.update(roomTypes).set(vals).where(eq(roomTypes.id, r.id)); continue; }
      const base = slugify(r.name); let slug = base, n = 1;
      while (taken.has(slug)) slug = `${base}-${++n}`;
      taken.add(slug);
      await tx.insert(roomTypes).values({ ...vals, slug, sort: ++sort });
    }
    const roomIds = (await tx.select({ id: roomTypes.id }).from(roomTypes)).map((r) => r.id);
    const seasonIds = (await tx.select({ id: seasons.id }).from(seasons)).map((s) => s.id);
    const keep = list.map((s) => s.id).filter((id): id is number => !!id && seasonIds.includes(id));
    if (keep.length) await tx.delete(seasons).where(notInArray(seasons.id, keep)); else await tx.delete(seasons);
    for (const s of list) {
      const vals = { name: s.name, kind: "high" as const, startsOn: s.startsOn, endsOn: s.endsOn, priority: 10 };
      let id = s.id && keep.includes(s.id) ? s.id : undefined;
      if (id) await tx.update(seasons).set(vals).where(eq(seasons.id, id));
      else id = (await tx.insert(seasons).values(vals).returning({ id: seasons.id }))[0].id;
      await tx.delete(seasonRates).where(eq(seasonRates.seasonId, id));
      const rows = Object.entries(s.rates).map(([rid, nightlyRate]) => ({ seasonId: id!, roomTypeId: Number(rid), nightlyRate })).filter((r) => roomIds.includes(r.roomTypeId));
      if (rows.length) await tx.insert(seasonRates).values(rows);
    }
  });
  return NextResponse.json({ ok: true });
}
