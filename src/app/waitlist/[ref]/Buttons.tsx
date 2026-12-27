"use client";
import { useState } from "react";

export default function Buttons({ offerRef, token, pay }: { offerRef: string; token: string; pay: boolean }) {
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function act(action: "accept" | "keep") {
    setBusy(true);
    const res = await fetch("/api/waitlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref: offerRef, token, action }) });
    const j = await res.json().catch(() => ({}));
    if (j.url) { window.location.href = j.url; return; }
    setMsg(res.ok ? "You are keeping your current room." : (j.error ?? "Something went wrong."));
    if (!res.ok) setBusy(false);
  }
  return (
    <>
      <button className="btn" disabled={busy} onClick={() => act("accept")}>{pay ? "Pay and switch" : "Switch now"}</button>
      <button className="more" disabled={busy} onClick={() => act("keep")}>Keep my current room</button>
      {msg && <div className="note" role="status">{msg}</div>}
    </>
  );
}
