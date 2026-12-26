type Props = { max: number; adults: number; ages: number[]; setAdults: (n: number) => void; setAges: (a: number[]) => void };
const to = (n: number, from = 0) => Array.from({ length: Math.max(0, n - from + 1) }, (_, i) => from + i);

export default function Party({ max, adults, ages, setAdults, setAges }: Props) {
  return (
    <>
      <label className="fld">Adults (12+)<select value={adults} onChange={(e) => setAdults(Number(e.target.value))}>{to(Math.max(adults, max - ages.length), 1).map((n) => <option key={n}>{n}</option>)}</select></label>
      <label className="fld">Children (under 12)<select value={ages.length} onChange={(e) => setAges(to(Number(e.target.value), 1).map((_, i) => ages[i] ?? 7))}>{to(Math.max(ages.length, Math.min(5, max - adults))).map((n) => <option key={n}>{n}</option>)}</select></label>
      {ages.map((a, i) => <label className="fld" key={i}>Child {i + 1} age<select value={a} onChange={(e) => setAges(ages.map((x, j) => (j === i ? Number(e.target.value) : x)))}>{to(11).map((n) => <option key={n}>{n}</option>)}</select></label>)}
      {adults + ages.length > 4 && <div className="note">Larger groups can choose a top suite or two rooms on the next step.</div>}
    </>
  );
}
