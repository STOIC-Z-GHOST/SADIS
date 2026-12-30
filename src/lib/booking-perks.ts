import type { Extras, Perks } from "./perks";
import { tierOf } from "./tier";

// Bookings made before perks were saved as data only have the wording, so this reads it. New bookings never do.
export function perksOf(x: Extras | null, slug: string, nights: number): Perks {
  if (x?.perks) return x.perks;
  const labels = x?.lines.map((l) => l.label) ?? [], inc = x?.included ?? [], tier = tierOf({ slug });
  return {
    tier,
    meals: tier !== "standard" || labels.some((l) => l.includes("Lunch and dinner")),
    breakfastDelivery: labels.some((l) => l.includes("In-room breakfast")),
    airport: inc.some((t) => t.startsWith("Airport")) || labels.some((l) => l.includes("Airport pickup")),
    carDays: tier === "top" ? nights + 1 : Number(labels.map((l) => l.match(/City Chauffeur, (\d+) day/)?.[1]).find(Boolean) ?? 0),
  };
}
