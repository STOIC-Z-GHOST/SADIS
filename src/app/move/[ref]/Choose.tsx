"use client";
import { useState } from "react";

// Two taps: the first asks, so an accidental tap or an email scanner changes nothing.
export default function Choose({ bookingRef, token, room, label }: { bookingRef: string; token: string; room?: string; label: string }) {
  const [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  async function go() {
    if (!asking) return setAsking(true);
    setBusy(true);
    const res = await fetch("/api/move", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref: bookingRef, token, room }) });
    const j = await res.json().catch(() => ({}));
    if (j.url) window.location.href = j.url;
    else if (res.ok) setMsg("Your full refund is on its way, within 10 business days.");
    else { setMsg(j.error ?? "Something went wrong."); setBusy(false); }
  }
  return (
    <>
      <button className="btn" disabled={busy} onClick={go}>{asking ? "Tap again to confirm" : label}</button>
      {msg && <div className="note" role="status">{msg}</div>}
    </>
  );
}
