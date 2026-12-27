import { CANCEL, conditionsFor } from "@/lib/policy";

export default function Conditions({ kind }: { kind?: keyof typeof CANCEL }) {
  return <div className="cond">{conditionsFor(kind).map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>;
}
