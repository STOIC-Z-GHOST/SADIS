"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { etb, stay } from "@/lib/fmt";

export type Row = { id: string; ref: string; name: string; email: string; phone: string | null; room: string; checkIn: string; checkOut: string; guests: number; bed: string | null; breakfast: boolean; total: number; status: string; notes: string | null; emailed: boolean; offers: string | null; extras: string };
const LABEL: Record<string, [string, string]> = { paid: ["Paid", "#2f6b3a"], pending: ["Awaiting payment", "#8a5a00"], review: ["Needs review", "#9C3F22"], cancelled: ["Cancelled", "#6a5646"], expired: ["Expired", "#6a5646"] };

export default function Table({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [status, setStatus] = useState("all");
  const [text, setText] = useState("");
  const shown = rows.filter((r) => (status === "all" || r.status === status) && `${r.ref} ${r.name} ${r.email}`.toLowerCase().includes(text.toLowerCase()));

  async function act(r: Row, to: "paid" | "cancelled") {
    const msg = to === "paid" ? `Mark ${r.ref} as paid?` : `Cancel ${r.ref}? This frees the room. Refunds are handled in the Chapa dashboard.`;
    if (!window.confirm(msg)) return;
    const res = await fetch(`/api/admin/bookings/${r.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: to }) });
    if (!res.ok) window.alert((await res.json().catch(() => ({}))).error ?? "Could not update");
    router.refresh();
  }

  async function resend(r: Row) {
    const res = await fetch(`/api/admin/bookings/${r.id}/email`, { method: "POST" });
    window.alert(res.ok ? `Confirmation email sent to ${r.email}` : (await res.json().catch(() => ({}))).error ?? "Could not send");
    router.refresh();
  }

  async function unavailable(r: Row) {
    if (!window.confirm(`Email ${r.email} that the ${r.room} for ${r.ref} is unavailable? They can choose a full refund or another room at 15% off. Lower that room's unit count in Rates so it is not sold again.`)) return;
    const res = await fetch(`/api/admin/bookings/${r.id}/unavailable`, { method: "POST" });
    window.alert(res.ok ? "Apology email sent" : (await res.json().catch(() => ({}))).error ?? "Could not send");
  }

  async function erase(r: Row) {
    if (!window.confirm(`Delete the personal details of ${r.name} (${r.email}) from all their bookings? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/bookings/${r.id}/erase`, { method: "POST" });
    if (!res.ok) window.alert((await res.json().catch(() => ({}))).error ?? "Could not delete");
    router.refresh();
  }

  return (
    <>
      <div className="filters">
        <label className="fld" style={{ flex: "none" }}>Search<input value={text} onChange={(e) => setText(e.target.value)} placeholder="Reference, name or email" /></label>
        <label className="fld" style={{ flex: "none" }}>Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All</option>{Object.entries(LABEL).filter(([k]) => k !== "cancelled").map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select>
        </label>
      </div>
      <div className="tw">
        <table>
          <thead><tr><th>REF</th><th>GUEST</th><th>ROOM</th><th>STAY</th><th>STATUS</th><th>TOTAL</th><th><span className="sr">ACTIONS</span></th></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td>{r.ref}</td>
                <td>{r.name}<div className="sm">{r.email}{r.phone ? ` · ${r.phone}` : ""}</div>{r.notes && <div className="sm">Note: {r.notes}</div>}</td>
                <td>{r.room}<div className="sm">{r.guests} {r.guests === 1 ? "guest" : "guests"} · {r.bed ? `${r.bed === "twin" ? "Twin" : "King"} (requested)` : "King"} · {r.breakfast ? "Breakfast" : "No breakfast"}</div>{r.offers && <div className="sm">Offers: {r.offers}</div>}{r.extras && <div className="sm">{r.extras}</div>}</td>
                <td>{stay(r.checkIn, r.checkOut)}</td>
                <td className="chip" style={{ color: LABEL[r.status][1] }}>{LABEL[r.status][0]}{r.status === "paid" && <div className="sm" style={{ fontWeight: 400 }}>{r.emailed ? "Email sent" : "Email not sent"}</div>}</td>
                <td>{etb(r.total)}</td>
                <td>
                  {(r.status === "pending" || r.status === "review") && <button className="mini go" onClick={() => act(r, "paid")}>Mark paid</button>}
                  {r.status === "paid" && <button className="mini" onClick={() => unavailable(r)}>Room unavailable</button>}
                  {r.status === "paid" && <button className="mini" onClick={() => resend(r)}>{r.emailed ? "Resend email" : "Send email"}</button>}
                  {["pending", "review", "paid"].includes(r.status) && <button className="mini" onClick={() => act(r, "cancelled")}>Cancel</button>}
                  {r.name !== "Deleted guest" && <button className="mini" onClick={() => erase(r)}>Delete guest data</button>}
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={7} className="sm">No reservations match.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
