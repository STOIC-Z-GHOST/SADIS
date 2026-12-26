// SAMPLE sizes, guest limits and features: replace with the hotel's real figures.
const BASE = ["Free Wi-Fi", "Smart TV", "Safe", "Walk-in shower"];
const INFO: Record<string, { size: number; max: number; features: string[] }> = {
  classic: { size: 24, max: 2, features: BASE },
  deluxe: { size: 30, max: 2, features: [...BASE, "Armchair seating"] },
  premier: { size: 34, max: 3, features: [...BASE, "Higher floor", "City view"] },
  "junior-suite": { size: 42, max: 3, features: [...BASE, "Sitting area", "Bathtub"] },
  "executive-suite": { size: 55, max: 3, features: [...BASE, "Living room", "Work desk", "Kitchenette"] },
  "diplomatic-suite": { size: 75, max: 4, features: [...BASE, "Living and dining area", "Meeting table", "Bathtub"] },
  "presidential-suite": { size: 120, max: 4, features: [...BASE, "Top floor", "Lounge", "Bathtub"] },
};
// Rooms added from the dashboard get a cautious default until they are listed above.
export const roomInfo = (slug: string) => INFO[slug] ?? { size: 0, max: 2, features: BASE };
