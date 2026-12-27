import assert from "node:assert/strict";
import { quote } from "../src/lib/pricing";

const seasons = [
  { startsOn: "2027-01-07", endsOn: "2027-01-10", priority: 2, rate: 3000 }, // peak
  { startsOn: "2027-01-01", endsOn: "2027-01-31", priority: 1, rate: 2000 }, // wide high season, lower priority
];
let q = quote("2027-01-24", "2027-01-27", 1000, [], 0);
assert.equal(q.nights, 3); assert.equal(q.total, 3000);                      // low season = base rate
q = quote("2027-01-06", "2027-01-09", 1000, seasons);
assert.deepEqual(q.lines.map((l) => l.rate), [2000, 3000, 3000]);              // priority wins, per night
q = quote("2027-01-10", "2027-01-12", 1000, seasons, 0.15);
assert.equal(q.subtotal, 5000); assert.equal(q.tax, 750); assert.equal(q.total, 5750); // check-out day not charged
q = quote("2027-01-24", "2027-01-26", 1000, [], 0.18, { guests: 2, breakfastRate: 300 });
assert.equal(q.rooms, 2000); assert.equal(q.breakfast, 1200); assert.equal(q.total, Math.round(3200 * 1.18)); // breakfast = guests x nights x rate, taxed
assert.throws(() => quote("2027-01-10", "2027-01-10", 1000, []));

// Offers. Jan 22 2027 is a Friday.
const LS = { id: 1, kind: "long_stay" as const, title: "Stay longer", description: "", percent: 10, minNights: 4, daysAhead: 0, freeGuests: 0 };
const EB = { id: 2, kind: "early_booking" as const, title: "Early booking", description: "", percent: 8, minNights: 0, daysAhead: 30, freeGuests: 0 };
const WB = { id: 3, kind: "weekend_breakfast" as const, title: "Weekend breakfast", description: "", percent: 0, minNights: 0, daysAhead: 0, freeGuests: 2 };
const ctx = { today: "2026-12-25", offers: [LS, EB, WB] };
q = quote("2027-01-25", "2027-01-28", 1000, [], 0.18, undefined, ctx);              // 3 nights, 31 days ahead: early booking 8%
assert.equal(q.discount, 240); assert.equal(q.total, Math.round(2760 * 1.18)); assert.deepEqual(q.applied.map((a) => a.id), [2]);
q = quote("2027-01-25", "2027-01-29", 1000, [], 0.18, undefined, ctx);              // 4 nights: both apply, the bigger one (10%) wins, no stacking
assert.equal(q.discount, 400); assert.deepEqual(q.applied.map((a) => a.id), [1]);
q = quote("2027-01-20", "2027-01-22", 1000, [], 0, undefined, ctx);                 // 26 days ahead, 2 nights: no discount
assert.equal(q.discount, 0); assert.equal(q.applied.length, 0);
q = quote("2027-01-22", "2027-01-24", 1000, [], 0, { guests: 3, breakfastRate: 700 }, ctx); // Fri + Sat nights: breakfast free for 2 of 3 guests
assert.equal(q.breakfast, 1400); assert.ok(q.applied.some((a) => a.id === 3));
q = quote("2027-01-25", "2027-01-27", 1000, [], 0, { guests: 2, breakfastRate: 700 }, ctx); // Mon + Tue: not a weekend, full price
assert.equal(q.breakfast, 2800); assert.ok(!q.applied.some((a) => a.id === 3));
q = quote("2027-01-22", "2027-01-24", 1000, [], 0, { guests: 2, breakfastRate: 0 }, ctx); // no breakfast offered by this room: nothing to save
assert.equal(q.breakfast, 0); assert.ok(!q.applied.some((a) => a.id === 3));
// Overlapping seasons: the higher rate wins, whatever order the database returns them in.
const lo = { startsOn: "2027-01-01", endsOn: "2027-01-10", priority: 10, rate: 1200 };
const hi = { startsOn: "2027-01-06", endsOn: "2027-01-08", priority: 10, rate: 1400 };
for (const list of [[lo, hi], [hi, lo]]) assert.equal(quote("2027-01-07", "2027-01-08", 1000, list).rooms, 1400);
// Returning guests: cheapest night in five is free, and a bigger percent offer is never stacked on it.
const stayLonger = { id: 1, kind: "long_stay", title: "Stay longer", percent: 10, minNights: 4 } as never;
const eq5 = (elite: boolean) => quote("2027-03-01", "2027-03-06", 1000, [], 0, undefined, { today: "2027-01-01", offers: [stayLonger], elite });
assert.equal(eq5(true).rooms - eq5(true).discount, 4000);
assert.equal(eq5(false).rooms - eq5(false).discount, 4500);
console.log("pricing ok");
