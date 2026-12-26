type Props = { max: number; adults: number; ages: number[]; setAdults: (n: number) => void; setAges: (a: number[]) => void };
const BANDS = [[0, "0–12 months"], [1, "1–4"], [5, "5–11"]] as const; // -1 means not chosen yet

export default function Party({ max, adults, ages, setAdults, setAges }: Props) {
  const step = (label: string, n: number, min: number, top: number, set: (n: number) => void) => (
    <div className="fld">{label}<span className="step">
      <button type="button" aria-label={`Fewer ${label}`} disabled={n <= min} onClick={() => set(n - 1)}>−</button><b>{n}</b>
      <button type="button" aria-label={`More ${label}`} disabled={n >= top} onClick={() => set(n + 1)}>+</button>
    </span></div>
  );
  return (
    <>
      {step("Adults (12+)", adults, 1, max - ages.length, setAdults)}
      {step("Children (under 12)", ages.length, 0, Math.min(5, max - adults), (n) => setAges(n > ages.length ? [...ages, -1] : ages.slice(0, n)))}
      {ages.map((a, i) => (
        <fieldset className="ages" key={i}><legend>Child {i + 1} age (required)</legend>
          {BANDS.map(([v, t]) => <button type="button" key={v} aria-pressed={a === v} onClick={() => setAges(ages.map((x, j) => (j === i ? v : x)))}>{t}</button>)}
        </fieldset>
      ))}
      {ages.includes(-1) && <div className="err">Choose each child’s age to continue.</div>}
      {adults + ages.length > 4 && <div className="note">Larger groups can choose a top suite or two rooms on the next step.</div>}
    </>
  );
}
