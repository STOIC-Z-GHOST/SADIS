import assert from "node:assert";
import { before, refundFor, type Policy } from "../src/lib/rates";

const day = 86_400_000, at = (d: number) => before("2027-06-30", d);
const p = (plan: "flex" | "nonref", holiday: boolean, booked = 60): Policy => ({ plan, holiday, firstNight: 100, bookedAt: new Date(at(booked)).toISOString() });
assert.equal(refundFor(p("flex", false), 200, "2027-06-30", at(3)), 200);
assert.equal(refundFor(p("flex", false), 200, "2027-06-30", at(1)), 100); // first night kept
assert.equal(refundFor(p("nonref", false), 200, "2027-06-30", at(30)), 0);
assert.equal(refundFor(p("flex", true), 200, "2027-06-30", at(14)), 200);
assert.equal(refundFor(p("flex", true), 200, "2027-06-30", at(10)), 100);
assert.equal(refundFor(p("flex", true), 200, "2027-06-30", at(6)), 0);
assert.equal(refundFor(p("flex", true, 10), 200, "2027-06-30", at(10) + day / 2), 200); // grace
assert.equal(refundFor(p("flex", true, 3), 200, "2027-06-30", at(3) + 1000), 0); // no grace at the last minute
console.log("rates ok");
