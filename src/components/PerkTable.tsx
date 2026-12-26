// What one room includes. The side-by-side comparison lives only on the Rooms page.
export default function Included({ slug }: { slug: string }) {
  const suite = /^(executive|diplomatic|presidential)-/.test(slug), top = /^(diplomatic|presidential)-/.test(slug);
  const items = suite
    ? [["Breakfast", "Free, in the restaurant or in-room"], ["Lunch and dinner", "Free"], ["Airport transfer", "Free"], ...(top ? [["Car and driver", "Free, dedicated car"]] : [])]
    : [["Breakfast", "Free for every guest"], ["Airport transfer", "Free on stays of 3 nights or more"], ["Welcome dinner", "Free on stays of 5 nights or more"]];
  return (
    <section className="perks">
      <h2>Included with your stay</h2>
      <div className="inc3">{items.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
      {!top && <p className="note">{suite ? "A city chauffeur" : "Lunch and dinner, and a city chauffeur,"} can be added at checkout.</p>}
    </section>
  );
}
