// Small "More details" / "Less" toggle for text a guest does not need in order to decide.
export default function More({ children }: { children: React.ReactNode }) {
  return <details className="fold"><summary><span className="show">More details</span><span className="hide">Less</span></summary>{children}</details>;
}
