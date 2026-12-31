import { infoOf } from "@/lib/room-info";
import { tierOf } from "@/lib/tier";

type Room = Parameters<typeof infoOf>[0] & { name: string; bedChoice: boolean; tier: string | null };

const has = (r: Room, f: string) => (infoOf(r).features.includes(f) ? "✓" : "–");

export default function Compare({ rooms }: { rooms: Room[] }) {
  const rows: [string, (slug: string, bedChoice: boolean, room: Room) => string][] = [
    ["Size", (_, __, r) => (infoOf(r).size ? `${infoOf(r).size} m²` : "–")],
    ["Bed", (_, c) => (c ? "King or Twin" : "King")],
    ["Guests", (_, __, r) => `${infoOf(r).max} (up to ${infoOf(r).maxAdults} adults)`],
    ["Bathtub", (_, __, r) => has(r, "Bathtub")],
    ["Living area", (_, __, r) => (/Living|Lounge|Sitting/i.test(infoOf(r).features.join()) ? "✓" : "–")],
    ["Kitchenette", (_, __, r) => has(r, "Kitchenette")],
    ["Breakfast", () => "Free"],
    ["Lunch and dinner", (_, __, r) => (tierOf(r) === "standard" ? "Add-on" : "Free")],
    ["Airport transfer", (_, __, r) => (tierOf(r) === "standard" ? "Free on 3+ nights" : "Free")],
    ["City chauffeur", (_, __, r) => (tierOf(r) === "top" ? "Free" : "Add-on")],
  ];
  return (
    <section className="wrap pad">
      <h2 className="center">Compare rooms</h2>
      <div className="compare"><table>
        <thead><tr><th />{rooms.map((r) => <th key={r.slug}>{r.name}</th>)}</tr></thead>
        <tbody>{rows.map(([label, value]) => <tr key={label}><th>{label}</th>{rooms.map((r) => <td key={r.slug}>{value(r.slug, r.bedChoice, r)}</td>)}</tr>)}</tbody>
      </table></div>
    </section>
  );
}
