import { eq } from "drizzle-orm";
import { db } from "@/db";
import { fxRates } from "@/db/schema";

// Display-only rates (1 ETB in each currency). Guests are always charged in ETB.
export type Rates = { USD: number; GBP: number };
const DAY = 86_400_000;
const REFRESH = DAY, MAX_AGE = 3 * DAY, RETRY = 3_600_000;

async function json(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(3000), cache: "no-store" });
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res.json();
}

const SOURCES: [string, () => Promise<Rates>][] = [
  ["nbe", async () => {
    const rows: { quote: string; rate: number }[] = await json("https://api.frankfurter.dev/v2/rates?base=ETB&quotes=USD,GBP&providers=NBE");
    const get = (q: string) => Number(rows.find((r) => r.quote === q)?.rate);
    return { USD: get("USD"), GBP: get("GBP") };
  }],
  ["currency-api", async () => {
    const d = await json("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/etb.json");
    return { USD: Number(d.etb?.usd), GBP: Number(d.etb?.gbp) };
  }],
];

// Rejects missing or absurd numbers, such as a rate quoted the wrong way round.
const sane = (r: Rates) => [r.USD, r.GBP].every((n) => Number.isFinite(n) && n > 0.0005 && n < 0.1);

let failedAt = 0;

export async function getRates(): Promise<Rates | null> {
  const [row] = await db.select().from(fxRates).where(eq(fxRates.id, 1));
  const age = row ? Date.now() - row.fetchedAt.getTime() : Infinity;
  const saved = row && age < MAX_AGE ? { USD: row.usd, GBP: row.gbp } : null;
  if (age < REFRESH || Date.now() - failedAt < RETRY) return saved;

  for (const [source, load] of SOURCES) {
    try {
      const r = await load();
      if (!sane(r)) throw new Error("rate out of range");
      // A jump of more than 10% is suspicious while the saved rate is still usable.
      if (saved && Math.abs(r.USD / saved.USD - 1) > 0.1) throw new Error("rate jumped");
      const values = { usd: r.USD, gbp: r.GBP, source, fetchedAt: new Date() };
      await db.insert(fxRates).values({ id: 1, ...values }).onConflictDoUpdate({ target: fxRates.id, set: values });
      return r;
    } catch (e) {
      console.error(`exchange rate from ${source} failed:`, e);
    }
  }
  failedAt = Date.now();
  return saved;
}
