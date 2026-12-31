import type { Tier } from "./tier";
import type { Policy } from "./rates";
// What is included and what costs extra. Pure rules, shared by checkout (preview) and the server (the charge).
// SAMPLE PRICES in ETB, before tax: replace with the hotel's real ones.
export const PRICES = { mealAdult: 1800, mealChild: 900, inRoomBreakfast: 300, airport: 1500, chauffeur: 4500, airportLarge: 2500, chauffeurLarge: 6500 }; // "Large": a bigger car for 4 or more guests


export type Choices = { meals?: boolean; inRoomBreakfast?: boolean; airport?: boolean; chauffeurDays?: number; party?: number; elite?: boolean };

export const carPrices = (party: number) => party >= 4 ? { airport: PRICES.airportLarge, chauffeur: PRICES.chauffeurLarge } : { airport: PRICES.airport, chauffeur: PRICES.chauffeur };
export type Line = { label: string; amount: number; detail?: string[] };

export function extrasFor(tier: Tier, nights: number, adults: number, ages: number[], c: Choices) {
  const suite = tier !== "standard", top = tier === "top";
  const half = ages.filter((a) => a >= 5).length, free = ages.length - half;
  const f = (n: number) => n.toLocaleString("en-US");
  const airportFree = suite || nights >= 3 || !!c.elite;
  const car = carPrices(c.party ?? adults + ages.length);
  const can = { meals: !suite, inRoomBreakfast: !suite, airport: !airportFree, chauffeur: !top };
  const included = ["Breakfast for every guest"];
  if (suite) included.push("Lunch and dinner", "In-room breakfast service");
  if (airportFree) included.push("Airport pickup and drop-off");
  if (top) included.push("Dedicated car and driver");
  const welcome = !suite && nights >= 5;
  if (welcome) included.push("A welcome dinner on your first night for everyone in the room");
  if (!suite && free) included.push("Lunch and dinner for children under age 5");

  const lines: Line[] = [];
  if (can.meals && c.meals) {
    const a = adults * PRICES.mealAdult * nights, k = half * PRICES.mealChild * nights;
    lines.push({ label: `Lunch and dinner (${nights} ${nights === 1 ? "night" : "nights"})`, amount: a + k, detail: [
      `${adults} ${adults === 1 ? "adult" : "adults"} × ${f(PRICES.mealAdult)} × ${nights}: ${f(a)} ETB`,
      ...(half ? [`${half} ${half === 1 ? "child" : "children"} (5–11) × ${f(PRICES.mealChild)} × ${nights}: ${f(k)} ETB`] : []),
    ] });
    // The welcome dinner is free, so it comes off the meal plan (dinner is half of a day's lunch and dinner).
    const dinner = welcome ? (adults * PRICES.mealAdult + half * PRICES.mealChild) / 2 : 0;
    if (dinner) lines.push({ label: "Free welcome dinner", amount: -dinner });
    if (c.elite) lines.push({ label: "Returning guest, 20% off meals", amount: -Math.round((a + k - dinner) * 0.2) });
  }
  if (can.inRoomBreakfast && c.inRoomBreakfast) lines.push({ label: "In-room breakfast delivery", amount: PRICES.inRoomBreakfast * nights });
  if (can.airport && c.airport) lines.push({ label: "Airport pickup and drop-off", amount: car.airport });
  const days = can.chauffeur ? Math.max(0, Math.min(nights, Math.floor(c.chauffeurDays ?? 0))) : 0;
  if (days) lines.push({ label: `City Chauffeur, ${days} ${days === 1 ? "day" : "days"}`, amount: car.chauffeur * days });
  if (days && c.elite) lines.push({ label: "Returning guest, 20% off chauffeur", amount: -Math.round(car.chauffeur * days * 0.2) });

  // What the booking gives, as data: ordering and "My stay" read this, never the wording above.
  const perks: Perks = { tier, meals: suite || !!c.meals, breakfastDelivery: can.inRoomBreakfast && !!c.inRoomBreakfast, airport: airportFree || !!c.airport, carDays: top ? nights + 1 : days };

  return { perks, can, included, lines, days, airport: airportFree || !!c.airport, total: lines.reduce((t, l) => t + l.amount, 0) };
}

// Stored with the booking, so staff, the guest and the email all see what was bought.
export type Perks = { tier: Tier; meals: boolean; breakfastDelivery: boolean; airport: boolean; carDays: number };
export type Extras = { apology?: number; voucherDays?: number; movedFrom?: string; perks?: Perks; policy?: Policy; choices?: Choices; price?: { nights: number; rooms: number; discount: number; tax: number }; childAges: number[]; included: string[]; lines: Line[]; flight?: string; arrival?: string; partner?: string; connecting?: boolean; crib?: boolean };

// Ages in whole years; 0 means under 12 months.
export const ageBand = (a: number) => (a === 0 ? "0–12 mo" : a === 1 ? "1 yr" : `${a} yrs`);
export const extrasText = (x: Extras | null | undefined) => !x ? "" : [
  x.partner ? `${x.partner.split(", ").length + 1}-room booking with ${x.partner}` : "",
  x.policy ? (x.policy.plan === "nonref" ? "Non-refundable rate" : x.policy.holiday ? "Holiday cancellation rule" : "Flexible rate") : "",
  x.voucherDays ? voucherText(x.voucherDays) : "",
  x.crib ? "Crib requested" : "",
  x.connecting ? "Connecting rooms requested (not guaranteed)" : "",
  x.childAges.length ? `Children's ages: ${x.childAges.map(ageBand).join(", ")}` : "",
  x.lines.some((l) => l.amount > 0) ? `Added: ${x.lines.filter((l) => l.amount > 0).map((l) => l.label).join(", ")}` : "",
  x.included.length ? `Included free: ${x.included.join(", ")}` : "",
  x.flight || x.arrival ? `Arrival: ${[x.flight, x.arrival?.replace("T", " ")].filter(Boolean).join(" · ")}` : "",
].filter(Boolean).join(". ");
export const agesFrom = (s: string | null) => (s ? s.split(",").map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 11).slice(0, 5) : []);

// One or two rooms. Meals follow each room's type; cars are charged once for the whole group.
export function stayExtras(rooms: { tier: Tier; adults: number; ages: number[] }[], nights: number, c: Choices) {
  const party = rooms.reduce((t, r) => t + r.adults + r.ages.length, 0);
  const free = rooms.map((r) => extrasFor(r.tier, nights, r.adults, r.ages, { elite: c.elite }).can);
  const airportFree = free.some((x) => !x.airport), carFree = free.some((x) => !x.chauffeur);
  const each = rooms.map((r, i) => extrasFor(r.tier, nights, r.adults, r.ages, {
    ...c, party, airport: i === 0 && !airportFree && c.airport, chauffeurDays: i === 0 && !carFree ? c.chauffeurDays : 0,
  }));
  const can = { meals: free.some((x) => x.meals), inRoomBreakfast: free.some((x) => x.inRoomBreakfast), airport: !airportFree, chauffeur: !carFree };
  return { rooms: each, can, // A perk only one of two rooms gets says which room, so "Lunch and dinner" never looks listed twice.
    included: [...new Set(each.flatMap((x, i) => x.included.map((t) => {
      const shared = rooms.length === 1 || t === "Airport pickup and drop-off" || t === "Dedicated car and driver" || each.every((o) => o.included.includes(t));
      return shared ? t : `${t} (room ${i + 1})`;
    })))], days: each[0].days, airport: airportFree || !!c.airport,
    lines: each.flatMap((x, i) => (rooms.length > 1 ? x.lines.map((l) => ({ ...l, label: `Room ${i + 1}: ${l.label}` })) : x.lines)), total: each.reduce((t, x) => t + x.total, 0) };
}

// The receipt for one room, as [label, amount]. Older bookings have no stored price parts, so they get no rows.
export function receiptRows(x: Extras | null | undefined, offers?: string | null): [string, number][] {
  if (!x?.price) return [];
  const { nights, rooms, discount, tax } = x.price;
  const net = rooms - discount + x.lines.reduce((t, l) => t + l.amount, 0);
  return [
    [`Room, ${nights} ${nights === 1 ? "night" : "nights"}`, rooms],
    ...(discount > 0 ? [[offers || "Discount", -discount] as [string, number]] : []),
    ...x.lines.map((l): [string, number] => [l.label.replace(/^Room \d: /, ""), l.amount]),
    [`Taxes and fees (${net ? Math.round((tax / net) * 100) : 0}%)`, tax],
    ...(x.apology ? [["Apology discount, 15%", -x.apology] as [string, number]] : []),
  ];
}

export const voucherText = (days: number) => `Meal voucher: lunch and dinner for each guest on ${days} ${days === 1 ? "day" : "days"} in our restaurant (breakfast is already included). Alcohol and room service not included`;
