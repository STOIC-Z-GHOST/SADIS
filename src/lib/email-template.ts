import { etb, long } from "./fmt";
import { conditionsFor, type CANCEL } from "./policy";

export type ConfirmationData = {
  ref: string; firstName: string; room: string; bedType: string | null; breakfast: boolean; checkIn: string; checkOut: string;
  guests: number; total: number; link: string; offers?: string; extras?: string; receipt?: [string, number][]; policy?: keyof typeof CANCEL; checkInTime?: string; checkOutTime?: string; phone?: string; email?: string;
};

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function renderConfirmation(d: ConfirmationData) {
  const rows: [string, string][] = [
    ["Reference", d.ref],
    ["Room", d.room],
    ["Bed", d.bedType ? `${d.bedType === "twin" ? "Twin" : "King"} (requested)` : "King"],
    ["Breakfast", d.breakfast ? "Included" : "Not included"],
    ...(d.extras ? ([["Extras", d.extras]] as [string, string][]) : []),
    ...(d.offers ? ([["Offers", d.offers]] as [string, string][]) : []),
    ["Check-in", long(d.checkIn) + (d.checkInTime ? `, from ${d.checkInTime}` : "")],
    ["Check-out", long(d.checkOut) + (d.checkOutTime ? `, by ${d.checkOutTime}` : "")],
    ["Guests", String(d.guests)],
    ...(d.receipt ?? []).map(([k, n]): [string, string] => [k, n < 0 ? `−${etb(-n)}` : etb(n)]),
    ["Total paid", etb(d.total)],
  ];
  const contact = [d.phone && `Phone: ${d.phone}`, d.email && `Email: ${d.email}`].filter(Boolean) as string[];
  const subject = `Booking confirmed · ${d.ref} · Sadis`;
  const text = [`Hello ${d.firstName},`, "", "Your booking at Sadis is confirmed. We look forward to welcoming you.", "", ...rows.map(([k, v]) => `${k}: ${v}`), "", `View your booking: ${d.link}`, "", "Booking conditions", ...conditionsFor(d.policy).map(([t, v]) => `${t}: ${v}`), ...(contact.length ? ["", "Questions? " + contact.join(" · ")] : [])].join("\n");
  const html = `<!doctype html><html><body style="margin:0;background:#F6F0E4;font-family:Arial,Helvetica,sans-serif;color:#2A1F17">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F0E4"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="height:10px;background:#9C3F22"></td></tr>
<tr><td style="padding:24px 8px 8px;font-family:Georgia,serif;font-size:22px;letter-spacing:6px"><span style="font-family:'Noto Serif Ethiopic',Georgia,serif;color:#9C3F22;font-size:28px;letter-spacing:0">፮</span> &nbsp;|&nbsp; SADIS</td></tr>
<tr><td style="background:#ffffff;border-radius:12px;padding:28px">
<h1 style="margin:0 0 12px;font-family:Georgia,serif;font-weight:normal;font-size:28px">Your booking is confirmed</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:1.5">Hello ${esc(d.firstName)}, thank you for booking with us. We look forward to welcoming you.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px">
${rows.map(([k, v], i) => `<tr><td style="padding:10px 0;border-top:1px solid #e3d6c2;color:#6a5646;width:38%">${esc(k)}</td><td style="padding:10px 0;border-top:1px solid #e3d6c2;${i === rows.length - 1 ? "font-weight:bold" : ""}">${esc(v)}</td></tr>`).join("\n")}
</table>
<p style="margin:24px 0 0"><a href="${esc(d.link)}" style="display:inline-block;background:#9C3F22;color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:8px;font-size:16px">View your booking</a></p>
<h2 style="margin:28px 0 0;font-family:Georgia,serif;font-weight:normal;font-size:20px">Booking conditions</h2>
${conditionsFor(d.policy).map(([t, v]) => `<p style="margin:14px 0 0;font-size:14px;line-height:1.5"><b>${esc(t)}</b><br>${esc(v)}</p>`).join("")}
</td></tr>
<tr><td style="padding:16px 8px;font-size:13px;color:#6a5646;line-height:1.5">${contact.length ? "Questions? " + contact.map(esc).join(" · ") : "Questions? Just reply to this email."}</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, html, text };
}
