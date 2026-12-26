import assert from "node:assert/strict";
import { renderConfirmation } from "../src/lib/email-template";

const base = { ref: "SD-ABC234", firstName: "Sara", room: "Deluxe Room", bedType: "twin", breakfast: true, checkIn: "2027-01-24", checkOut: "2027-01-27", guests: 2, total: 12345, link: "https://x.test/booking/SD-ABC234" };
let m = renderConfirmation(base);
assert.match(m.subject, /SD-ABC234/);
assert.match(m.text, /Twin \(requested\)/); assert.match(m.text, /12,345 ETB/); assert.match(m.html, /Breakfast/);
assert.doesNotMatch(m.text, /Check-in: [^\n]*, from \d/);                 // no time on the date row unless configured
assert.match(m.text, /Booking conditions/);
m = renderConfirmation({ ...base, firstName: '<img src=x onerror=alert(1)>', checkInTime: "14:00", phone: "+251 11 000 0000" });
assert.ok(!m.html.includes("<img src=x")); assert.match(m.html, /&lt;img/);   // guest input is escaped
assert.match(m.text, /from 14:00/); assert.match(m.html, /\+251 11 000 0000/);
console.log("email ok");
