"use client";
import { useState } from "react";

export default function PerksBox({ unlocked, onUnlock }: { unlocked: boolean; onUnlock: (email: string, token: string) => void }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  async function post(path: string, body: object) {
    setErr("");
    const res = await fetch(`/api/perks/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) setErr(j.error ?? "Something went wrong. Please try again.");
    return res.ok ? j : null;
  }
  const send = async () => (await post("send", { email })) && setSent(true);
  const verify = async () => { const j = await post("verify", { email, code }); if (j) onUnlock(email.trim(), j.token); };
  const enter = (run: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); run(); } };

  if (unlocked) return <section className="card"><h2>Returning guest</h2><div className="good">✓ Your perks are applied to this booking.</div></section>;
  return (
    <section className="card perkbox">
      <h2>Stayed with us before?</h2>
      <label className="fld">Email you booked with<input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setSent(false); }} onKeyDown={enter(send)} /></label>
      <button type="button" className="btn" disabled={!email.includes("@")} onClick={send}>{sent ? "Send a new code" : "Send code"}</button>
      {sent && <>
        <div className="note">If this email qualifies, we have sent a 6-digit code. It lasts 10 minutes. A new code can be sent after a minute. Nothing after a few minutes? Check your spam folder, and check your email address for typos.</div>
        <label className="fld">Code<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} onKeyDown={enter(verify)} /></label>
        <button type="button" className="btn" disabled={code.length !== 6} onClick={verify}>Unlock perks</button>
      </>}
      {err && <div className="err" role="alert">{err}</div>}
    </section>
  );
}
