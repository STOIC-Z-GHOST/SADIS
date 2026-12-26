import { CONDITIONS } from "@/lib/policy";

export default function Conditions() {
  return <div className="cond">{CONDITIONS.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>;
}
