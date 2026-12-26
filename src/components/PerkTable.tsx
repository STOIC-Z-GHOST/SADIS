const ROWS = [
  ["Breakfast", "Free", "Free, restaurant or in-room", "Free, restaurant or in-room"],
  ["Lunch and dinner", "Add-on. Welcome dinner on 5+ nights", "Free", "Free"],
  ["Airport transfer", "Free on 3+ nights, otherwise add-on", "Free", "Free"],
  ["City chauffeur", "Add-on", "Add-on", "Free, dedicated car"],
];

export default function PerkTable() {
  return (
    <div className="perks">
      <h2>What is included</h2>
      <table><thead><tr><th /><th>Classic to Junior</th><th>Executive</th><th>Diplomatic and Presidential</th></tr></thead>
        <tbody>{ROWS.map(([h, ...c]) => <tr key={h}><th>{h}</th>{c.map((t, i) => <td key={i}>{t}</td>)}</tr>)}</tbody></table>
      <p className="note">Children under the age of 5 eat free, and ages 5–11 pay half for meal add-ons.</p>
    </div>
  );
}
