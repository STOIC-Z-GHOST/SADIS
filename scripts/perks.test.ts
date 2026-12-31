import { groupOptions } from "../src/lib/group";
import assert from "node:assert";
import { extrasFor, receiptRows, stayExtras } from "../src/lib/perks";
import { tierOf } from "../src/lib/tier";
import { fits, infoOf, splitRooms, split } from "../src/lib/room-info";

let x = extrasFor("standard", 5, 2, [7], { meals: true, chauffeurDays: 2 });
assert.equal(x.total, 22500 - 2250 + 9000); // meals, less the welcome dinner, plus 2 chauffeur days
x = extrasFor("standard", 2, 1, [4], { meals: true, airport: true, chauffeurDays: 9 });
assert.equal(x.total, 3600 + 1500 + 9000); // under 5 eats free; days are capped at nights
x = extrasFor("top", 2, 2, [], { meals: true, inRoomBreakfast: true, airport: true, chauffeurDays: 2 });
assert.equal(x.total, 0); // everything is included, so nothing can be charged
assert.equal(extrasFor("suite", 1, 2, [], { chauffeurDays: 1 }).total, 4500);
// Two rooms: cars are charged once, and each room keeps at least one adult within its limits.
const deluxe = infoOf({ slug: "deluxe" }), exec = infoOf({ slug: "executive-suite" });
assert.equal(fits(exec, 2, [3, 6, 0]), true); // one baby is not counted
assert.equal(fits(exec, 2, [3, 6, 2]), false); // a 2-year-old is
assert.equal(fits(exec, 2, [6, 1, 0]), true); // the second baby counts
assert.equal(fits(exec, 2, [3, 1, 0]), true);
assert.equal(fits(infoOf({ slug: "executive-suite", maxChildren: 0 }), 2, [0]), true);
const pres = infoOf({ slug: "presidential-suite" }), dip = infoOf({ slug: "diplomatic-suite" }), premier = infoOf({ slug: "premier" });
assert.equal(splitRooms([dip, dip, premier], 10, [4, 5])?.length, 3);
assert.equal(splitRooms([premier, premier, premier], 10, [4, 5]), null); // only 6 adults
assert.equal(splitRooms([pres], 6, [4, 5, 0])?.length, 1);
const g = groupOptions([{ slug: "p", name: "P", info: pres, free: 1, perNight: 1, total: 1 }], 10, []);
assert.deepEqual([g.options.length, g.smaller?.adults], [0, 6]);
assert.deepEqual(split(deluxe, deluxe, 4, [3, 8])?.map((p) => [p.adults, p.ages.length]), [[2, 1], [2, 1]]);
assert.equal(split(deluxe, deluxe, 1, [3]), null);
assert.equal(fits(infoOf({ slug: "junior-suite" }), 4, [5, 6]), false);
const two = [{ tier: "standard" as const, adults: 2, ages: [] }, { tier: "standard" as const, adults: 2, ages: [] }];
assert.equal(stayExtras(two, 2, { airport: true, chauffeurDays: 1 }).total, 2500 + 6500);
assert.equal(extrasFor("standard", 1, 1, [0, 1, 5], { meals: true }).total, 1800 + 900); // only the 5–11 band pays half
const rows = receiptRows({ childAges: [], included: [], lines: [{ label: "Room 1: Lunch", amount: 100 }], price: { nights: 2, rooms: 1000, discount: 100, tax: 180 } }, "Stay longer");
assert.equal(rows.reduce((t, r) => t + r[1], 0), 1000 - 100 + 100 + 180); // the rows add up to the total charged
assert.equal(rows[2][0], "Lunch");
// Perks are saved as data, and a renamed or newly added suite follows its setting rather than its name.
assert.deepEqual(extrasFor("top", 2, 2, [], {}).perks, { tier: "top", meals: true, breakfastDelivery: false, airport: true, carDays: 3 });
assert.equal(tierOf({ slug: "garden-suite", tier: "suite" }), "suite");
assert.equal(tierOf({ slug: "executive-suite", tier: null }), "suite");
// After a move the receipt rows still add up to what was charged.
const moved = receiptRows({ childAges: [], included: [], lines: [], price: { nights: 1, rooms: 1000, discount: 0, tax: 180 }, apology: 177 });
assert.equal(moved.reduce((t, r) => t + r[1], 0), 1003);
console.log("perks ok");
