import { roomInfo } from "@/lib/room-info";
import { ROOM_DEFS } from "../../scripts/rooms";

const suite = (s: string) => /^(executive|diplomatic|presidential)-/.test(s);
const top = (s: string) => /^(diplomatic|presidential)-/.test(s);
const has = (s: string, f: string) => (roomInfo(s).features.includes(f) ? "✓" : "–");

export default function Compare() {
  const rows: [string, (slug: string, bedChoice: boolean) => string][] = [
    ["Size", (s) => `${roomInfo(s).size} m²`],
    ["Bed", (_, c) => (c ? "King or Twin" : "King")],
    ["Guests", (s) => `${roomInfo(s).max} (up to ${roomInfo(s).maxAdults} adults)`],
    ["Bathtub", (s) => has(s, "Bathtub")],
    ["Living area", (s) => (/Living|Lounge|Sitting/.test(roomInfo(s).features.join()) ? "✓" : "–")],
    ["Kitchenette", (s) => has(s, "Kitchenette")],
    ["Breakfast", () => "Free"],
    ["Lunch and dinner", (s) => (suite(s) ? "Free" : "Add-on")],
    ["Airport transfer", (s) => (suite(s) ? "Free" : "Free on 3+ nights")],
    ["City chauffeur", (s) => (top(s) ? "Free" : "Add-on")],
  ];
  return (
    <section className="wrap pad">
      <h2 className="center">Compare rooms</h2>
      <div className="compare"><table>
        <thead><tr><th />{ROOM_DEFS.map((r) => <th key={r.slug}>{r.name}</th>)}</tr></thead>
        <tbody>{rows.map(([label, value]) => <tr key={label}><th>{label}</th>{ROOM_DEFS.map((r) => <td key={r.slug}>{value(r.slug, r.bedChoice)}</td>)}</tr>)}</tbody>
      </table></div>
    </section>
  );
}
