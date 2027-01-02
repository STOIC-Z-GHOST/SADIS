"use client";
import { useEffect, useSyncExternalStore } from "react";
import type { Rates } from "@/lib/fx";

const CODES = ["ETB", "USD", "GBP"] as const;
type Code = (typeof CODES)[number];
type State = { code: Code; rates: Rates | null };

// One small store, so the header switch and every price stay in step.
const START: State = { code: "ETB", rates: null };
let state = START, loaded = false;
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach((f) => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

function useCurrency() {
  const s = useSyncExternalStore(subscribe, () => state, () => START);
  useEffect(() => {
    if (loaded) return;
    loaded = true;
    try { const c = localStorage.getItem("currency") as Code; if (CODES.includes(c)) set({ code: c }); } catch {}
    fetch("/api/fx").then((r) => r.json()).then((d) => set({ rates: d.rates })).catch(() => { loaded = false; });
  }, []);
  return s;
}

export function CurrencySwitch() {
  const { code, rates } = useCurrency();
  if (!rates) return null;
  const pick = (c: Code) => { set({ code: c }); try { localStorage.setItem("currency", c); } catch {} };
  return (
    <div className="cur">
      <span className="cur-label">Currency</span>
      <div className="cseg" role="group" aria-label="Currency">
        {CODES.map((c) => <button key={c} type="button" aria-pressed={c === code} onClick={() => pick(c)}>{c}</button>)}
      </div>
    </div>
  );
}

// The estimate in the chosen currency, or null while showing ETB.
export function useEstimate() {
  const { code, rates } = useCurrency();
  if (code === "ETB" || !rates) return null;
  return (etb: number) => `≈ ${code === "USD" ? "US$" : "£"}${Math.round(etb * rates[code]).toLocaleString("en-US")}`;
}

export function Estimate({ etb, className = "est" }: { etb: number; className?: string }) {
  const est = useEstimate();
  return est ? <span className={className}>{est(etb)} (estimate)</span> : null;
}
