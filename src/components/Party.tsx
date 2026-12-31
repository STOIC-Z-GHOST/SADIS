type Props = { maxKids?: number; groupHref?: string; max: number; adults: number; ages: number[]; setAdults: (n: number) => void; setAges: (a: number[]) => void };
const label = (a: number) => (a < 0 ? "Age" : a === 0 ? "0–12 mo" : a === 1 ? "1 yr" : `${a} yrs`); // -1 means not chosen yet

export default function Party({ maxKids = 5, groupHref, max, adults, ages, setAdults, setAges }: Props) {
  const step = (name: string, hint: string, n: number, min: number, top: number, set: (n: number) => void) => (
    <div className="row party">
      <span>{name}<br /><span className="note">{hint}</span></span>
      <span className="step">
        <button type="button" aria-label={`Fewer ${name}`} disabled={n <= min} onClick={() => set(n - 1)}>−</button><b>{n}</b>
        <button type="button" aria-label={`More ${name}`} disabled={n >= top} onClick={() => set(n + 1)}>+</button>
      </span>
    </div>
  );
  const age = (i: number, v: number) => setAges(ages.map((x, j) => (j === i ? v : x)));
  return (
    <>
      {step("Adults", "12 and over", adults, 1, max - ages.length, setAdults)}
      {step("Children", "Under 12", ages.length, 0, Math.min(maxKids, max - adults), (n) => setAges(n > ages.length ? [...ages, -1] : ages.slice(0, n)))}
      {ages.length > 0 && <div className="kidgrid">
        {ages.map((a, i) => (
          <div className="kid" key={i}>
            <span>Child {i + 1}</span>
            <div className="step">
              <button type="button" aria-label={`Child ${i + 1} younger`} disabled={a <= 0} onClick={() => age(i, a - 1)}>−</button>
              {/* The real list sits invisibly over the age, so tapping it picks any age directly. */}
              <label className={a < 0 ? "val unset" : "val"}>{label(a)}<span className="caret"> ▾</span>
                <select aria-label={`Child ${i + 1} age`} value={a} onChange={(e) => age(i, Number(e.target.value))}>
                  <option value={-1} disabled>Age</option>
                  {Array.from({ length: 12 }, (_, n) => <option key={n} value={n}>{label(n)}</option>)}
                </select>
              </label>
              <button type="button" aria-label={`Child ${i + 1} older`} disabled={a >= 11} onClick={() => age(i, a + 1)}>+</button>
            </div>
          </div>
        ))}
      </div>}
      {ages.includes(-1) && <div className="err">Choose each child’s age to continue.</div>}
      {groupHref && (adults + ages.length >= max || ages.length >= maxKids) && <div role="status">Limit reached. <a href={groupHref} style={{ color: "var(--terra)", textDecoration: "underline" }}>Book as a group →</a></div>}
    </>
  );
}
