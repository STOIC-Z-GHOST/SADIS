// Offers are pure data + rules, so the browser, the server and the admin preview all agree.
export type Offer = {
  id: number; kind: "long_stay" | "early_booking" | "weekend_breakfast"; title: string; description: string;
  percent: number; minNights: number; daysAhead: number; freeGuests: number;
};
export const KINDS: Record<Offer["kind"], string> = {
  long_stay: "Longer stay: % off from a number of nights",
  early_booking: "Early booking: % off when booked this many days ahead",
  weekend_breakfast: "Weekend breakfast: free breakfast for some guests",
};
const W = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const n = (x: number) => (x >= 0 && x <= 10 ? W[x] : String(x));

export function offerText(o: Pick<Offer, "kind" | "percent" | "minNights" | "daysAhead" | "freeGuests">) {
  if (o.kind === "long_stay") return `${o.percent}% off stays of ${n(o.minNights)} nights or more.`;
  if (o.kind === "early_booking") return `Book ${o.daysAhead} days ahead and save ${o.percent}%.`;
  return `Breakfast for ${n(o.freeGuests)} with a weekend stay.`;
}
export const describe = (o: Offer) => o.description.trim() || offerText(o);
