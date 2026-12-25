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
console.log("pricing ok");
