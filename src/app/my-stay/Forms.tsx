"use client";
import { useState } from "react";

async function call(body: object) {
  const res = await fetch("/api/stay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  return res.ok ? "" : (j.error ?? "Something went wrong. Please try again.");
}

export function SignIn() {
  const [ref, setRef] = useState(""), [email, setEmail] = useState(""), [code, setCode] = useState("");
  const [sent, setSent] = useState(false), [err, setErr] = useState("");
  return (
    <div className="stay">
      <form className="card" onSubmit={async (e) => { e.preventDefault(); const m = await call({ action: "send", ref, email }); setErr(m); setSent(!m); }}>
        <h2>Manage your stay</h2>
        <label className="fld">Booking code<input required placeholder="SD-8R9NL7" value={ref} onChange={(e) => setRef(e.target.value.toUpperCase())} /></label>
        <label className="fld">Email used to book<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <button className="btn">{sent ? "Send a new code" : "Send me a code"}</button>
      </form>
      {sent && <form className="card" onSubmit={async (e) => { e.preventDefault(); const m = await call({ action: "open", ref, email, code }); if (m) setErr(m); else location.reload(); }}>
        <h2>Check your email</h2>
        <div className="note">If the details match a booking, we have sent a 6-digit code. It lasts 10 minutes. Nothing after a few minutes? Check your spam folder, and check your email address for typos.</div>
        <label className="fld">Code<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></label>
        <button className="btn" disabled={code.length !== 6}>Open my stay</button>
      </form>}
      {err && <div className="err" role="alert">{err}</div>}
    </div>
  );
}

// A form that sends one request, then reloads to show the new state.
export function Action({ action, button, confirm, plain, children }: { action: string; button: string; confirm?: string; plain?: boolean; children?: React.ReactNode }) {
  const [err, setErr] = useState(""), [asking, setAsking] = useState(false), [busy, setBusy] = useState(false);
  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      if (confirm && !asking) return setAsking(true);
      setBusy(true);
      const data: Record<string, unknown> = { action };
      new FormData(e.currentTarget).forEach((v, k) => { data[k] = v; });
      const m = await call(data);
      if (m) { setErr(m); setBusy(false); } else location.reload();
    }}>
      {children}
      {asking && <div className="err">{confirm}</div>}
      <button className={plain ? "more" : "btn"} disabled={busy}>{asking ? "Yes, cancel my booking" : button}</button>
      {asking && <button type="button" className="more" onClick={() => setAsking(false)}>Keep my booking</button>}
      {err && <div className="err" role="alert">{err}</div>}
    </form>
  );
}
