import { offerFreed } from "@/lib/waitlist";
import { after, NextResponse } from "next/server";
import { db } from "@/db";
import { fits, infoOf, split, whyNot } from "@/lib/room-info";
import { tierOf } from "@/lib/tier";
import { agesFrom } from "@/lib/perks";
import { quote } from "@/lib/pricing";
import { loadOffers, loadSeasonRates, maxBooked, orderedRoomTypes, todayInAddis } from "@/lib/data";

const D = /^\d{4}-\d{2}-\d{2}$/;

// Room cards for a stay, with offers already applied. Never exposes how many rooms exist, only whether the dates are open.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const [checkIn, checkOut] = [q.get("in") ?? "", q.get("out") ?? ""];
  const guests = Math.min(8, Math.max(1, Number(q.get("guests")) || 2));
  if (!D.test(checkIn) || !D.test(checkOut) || checkIn < todayInAddis()) return NextResponse.json({ error: "Invalid dates" }, { status: 400 });
  const ages = agesFrom(q.get("ages"));
  const adults = Math.max(1, guests - ages.length);
  const taxRate = Number(process.env.TAX_RATE ?? 0.18);
  try {
    const ctx = { today: todayInAddis(), offers: await loadOffers(db) };
    const rooms = await Promise.all((await orderedRoomTypes(db)).map(async (rt) => {
      const seasons = await loadSeasonRates(db, rt.id);
      const plain = quote(checkIn, checkOut, rt.baseRate, seasons, taxRate, { guests, breakfastRate: 0 }, ctx);
      const withBf = quote(checkIn, checkOut, rt.baseRate, seasons, taxRate, { guests, breakfastRate: rt.breakfastRate }, ctx);
      const free = rt.units - (await maxBooked(db, rt.id, checkIn, checkOut));
      return {
        slug: rt.slug, name: rt.name, blurb: rt.blurb, bedChoice: rt.bedChoice, breakfastRate: rt.breakfastRate, photo: rt.photo,
        nights: plain.nights, roomsTotal: plain.rooms, avgRate: Math.round(plain.rooms / plain.nights), available: free > 0 && fits(infoOf(rt), adults, ages), suite: tierOf(rt) !== "standard", info: infoOf(rt), why: whyNot(infoOf(rt), adults, ages), tooSmall: !fits(infoOf(rt), adults, ages), open: free > 0, two: free > 1,
        totalNoBf: plain.total, totalBf: withBf.total, offers: plain.applied.map((a) => a.title),
        bfOffers: withBf.applied.filter((a) => a.kind === "weekend_breakfast").map((a) => a.title), freeBfGuests: plain.freeBfGuests,
      };
    }));
    // Two-room choices for groups: the cheapest, the cheapest matching pair and the cheapest with a suite.
    const all = adults > 1 && guests > 2 ? rooms.flatMap((a, i) => rooms.slice(i).filter((z) => a.open && (z === a ? a.two : z.open) && split(a.info, z.info, adults, ages))
      .map((z) => ({ a: a.slug, b: z.slug, perNight: a.avgRate + z.avgRate, total: a.totalNoBf + z.totalNoBf }))).sort((x, y) => x.total - y.total) : [];
    const pairs = [...new Set([all[0], all.find((p) => p.a === p.b && p !== all[0]), all.find((p) => rooms.some((x) => x.suite && (x.slug === p.a || x.slug === p.b)) && p !== all[0])].filter((p) => !!p))];
    after(() => offerFreed().catch(console.error));
    return NextResponse.json({ taxRate, rooms, pairs });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
