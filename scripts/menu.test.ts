import assert from "node:assert";
import { priceOrder, served } from "../src/lib/menu";

const lower = { breakfast: 2, mains: 2, suite: false, breakfastDelivery: false };
assert.equal(priceOrder({ doro: 1, beyaynetu: 1, coffee: 1 }, lower).total, 472); // included meals, coffee and delivery
assert.equal(priceOrder({ doro: 3 }, lower).total, Math.round((900 + 150) * 1.18)); // only the third meal is charged
assert.equal(priceOrder({ doro: 2, firfir: 2 }, { ...lower, suite: true }).total, 0);
assert.equal(priceOrder({ firfir: 2 }, { ...lower, breakfastDelivery: true }).total, 0);
assert.equal(served("main", "12:00"), true);
assert.equal(served("main", "16:00"), false);
console.log("menu ok");
