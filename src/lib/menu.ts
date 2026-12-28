// Room ordering rules, shared by the order screen (preview) and the server (the charge).
// SAMPLE menu and prices in ETB, before tax: replace with the hotel's real ones.
export type Kind = "breakfast" | "main" | "extra";
export type Item = { id: string; name: string; note: string; kind: Kind; price: number };
export const MENU: Item[] = [
  { id: "firfir", name: "Firfir breakfast", note: "Injera firfir, egg, fruit", kind: "breakfast", price: 450 },
  { id: "continental", name: "Continental breakfast", note: "Bread, eggs, fruit, coffee", kind: "breakfast", price: 450 },
  { id: "doro", name: "Doro wat", note: "Chicken stew, egg, injera", kind: "main", price: 900 },
  { id: "beyaynetu", name: "Vegetable beyaynetu", note: "Fasting platter", kind: "main", price: 900 },
  { id: "fish", name: "Grilled fish", note: "Lemon, seasonal vegetables", kind: "main", price: 900 },
  { id: "coffee", name: "Ethiopian coffee", note: "Pot for two", kind: "extra", price: 250 },
  { id: "juice", name: "Fresh juice", note: "Mango or avocado", kind: "extra", price: 180 },
];
export const DELIVERY_FEE = 150, TAX = 0.18, ASAP_NOTE = "about 30–45 minutes";
export const HOURS: Record<Kind, [string, string][]> = {
  breakfast: [["06:30", "10:30"]],
  main: [["12:00", "15:00"], ["18:30", "22:00"]],
  extra: [["06:30", "22:30"]],
};
export const hoursText: Record<Kind, string> = { breakfast: "6:30 – 10:30", main: "12:00 – 3:00 and 6:30 – 10:00 PM", extra: "6:30 AM – 10:30 PM" };
export const served = (kind: Kind, time: string) => HOURS[kind].some(([a, z]) => time >= a && time <= z);

export type Cover = { breakfast: number; mains: number; suite: boolean; breakfastDelivery: boolean }; // what is still free on that day

export function priceOrder(qty: Record<string, number>, cover: Cover) {
  const left = { breakfast: cover.breakfast, main: cover.mains, extra: 0 };
  const lines = MENU.filter((m) => qty[m.id] > 0).map((m) => {
    const n = qty[m.id], free = Math.min(n, left[m.kind]);
    left[m.kind] -= free;
    return { id: m.id, name: m.name, qty: n, free, amount: (n - free) * m.price };
  });
  const onlyBreakfast = lines.every((l) => MENU.find((m) => m.id === l.id)!.kind === "breakfast");
  const fee = !lines.length || cover.suite || (onlyBreakfast && cover.breakfastDelivery) ? 0 : DELIVERY_FEE;
  const sub = lines.reduce((t, l) => t + l.amount, 0) + fee, tax = Math.round(sub * TAX);
  return { lines, fee, tax, total: sub + tax };
}
