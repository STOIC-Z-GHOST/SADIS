import { roomInfo } from "@/lib/room-info";
import { tierOf } from "@/lib/tier";

type Room = { slug: string; name: string; bedChoice: boolean; tier: string | null };

const has = (s: string, f: string) => (roomInfo(s).features.includes(f) ? "✓" : "–");

export default function Compare({ rooms }: { rooms: Room[] }) {
  const rows: [string, (slug: string, bedChoice: boolean, room: Room) => string][] = [
    ["Size", (s) => (roomInfo(s).size ? `${roomInfo(s).size} m²` : "–")],
    ["Bed", (_, c) => (c ? "King or Twin" : "King")],
    ["Guests", (s) => `${roomInfo(s).max} (up to ${roomInfo(s).maxAdults} adults)`],
    ["Bathtub", (s) => has(s, "Bathtub")],
    ["Living area", (s) => (/Living|Lounge|Sitting/.test(roomInfo(s).features.join()) ? "✓" : "–")],
    ["Kitchenette", (s) => has(s, "Kitchenette")],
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
