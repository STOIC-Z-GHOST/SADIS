import More from "@/components/More";
import { CANCEL, conditionsFor } from "@/lib/policy";

export default function Conditions({ kind }: { kind?: keyof typeof CANCEL }) {
  const block = ([t, d]: [string, string]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>;
  const [first, ...rest] = conditionsFor(kind);
  // At checkout (a rate is chosen) its cancellation rule stays open and the rest folds away. The terms page shows all.
  return <div className="cond">{block(first)}{kind ? <More><div className="cond">{rest.map(block)}</div></More> : rest.map(block)}</div>;
}
