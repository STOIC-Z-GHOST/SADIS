import assert from "node:assert";
import { extrasFor, receiptRows, stayExtras } from "../src/lib/perks";
import { fits, split } from "../src/lib/room-info";

let x = extrasFor("deluxe", 5, 2, [7], { meals: true, chauffeurDays: 2 });
assert.equal(x.total, 22500 - 2250 + 9000); // meals, less the welcome dinner, plus 2 chauffeur days
x = extrasFor("classic", 2, 1, [4], { meals: true, airport: true, chauffeurDays: 9 });
assert.equal(x.total, 3600 + 1500 + 9000); // under 5 eats free; days are capped at nights
x = extrasFor("presidential-suite", 2, 2, [], { meals: true, inRoomBreakfast: true, airport: true, chauffeurDays: 2 });
assert.equal(x.total, 0); // everything is included, so nothing can be charged
assert.equal(extrasFor("executive-suite", 1, 2, [], { chauffeurDays: 1 }).total, 4500);
// Two rooms: cars are charged once, and each room keeps at least one adult within its limits.
assert.deepEqual(split("deluxe", "deluxe", 4, [3, 8])?.map((p) => [p.adults, p.ages.length]), [[2, 1], [2, 1]]);
assert.equal(split("deluxe", "deluxe", 1, [3]), null);
assert.equal(fits("junior-suite", 4, 2), false);
const two = [{ slug: "deluxe", adults: 2, ages: [] }, { slug: "deluxe", adults: 2, ages: [] }];
assert.equal(stayExtras(two, 2, { airport: true, chauffeurDays: 1 }).total, 2500 + 6500);
assert.equal(extrasFor("classic", 1, 1, [0, 1, 5], { meals: true }).total, 1800 + 900); // only the 5–11 band pays half
const rows = receiptRows({ childAges: [], included: [], lines: [{ label: "Room 1: Lunch", amount: 100 }], price: { nights: 2, rooms: 1000, discount: 100, tax: 180 } }, "Stay longer");
assert.equal(rows.reduce((t, r) => t + r[1], 0), 1000 - 100 + 100 + 180); // the rows add up to the total charged
assert.equal(rows[2][0], "Lunch");
console.log("perks ok");
