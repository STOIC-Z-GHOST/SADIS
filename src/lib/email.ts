import { kindOf } from "./rates";
import { extrasText, receiptRows } from "./perks";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bookings, foodOrders, roomTypes } from "@/db/schema";
import { renderConfirmation, esc } from "./email-template";
import { etb, stay } from "./fmt";

// Sends through Resend. Never throws: a failed email must not undo a confirmed payment.
async function send(m: { to: string | string[]; subject: string; html: string; text: string; key: string }) {
  const [key, from] = [process.env.RESEND_API_KEY, process.env.EMAIL_FROM];
  if (!key || !from) { console.warn("Email skipped: set RESEND_API_KEY and EMAIL_FROM"); return false; }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": m.key },
      body: JSON.stringify({ from, to: m.to, subject: m.subject, html: m.html, text: m.text, reply_to: process.env.HOTEL_EMAIL || undefined }),
    });
    if (!res.ok) { console.error("Email failed", res.status, await res.text().catch(() => "")); return false; }
    return true;
  } catch (e) { console.error("Email error", e); return false; }
}

const load = async (id: string) => (await db.select({ b: bookings, room: roomTypes.name }).from(bookings).innerJoin(roomTypes, eq(roomTypes.id, bookings.roomTypeId)).where(eq(bookings.id, id)))[0];

// Guest confirmation. Safe to call repeatedly: it only sends once per booking (emailSentAt), unless staff clear it to resend.
export async function sendConfirmation(id: string) {
  try {
    const r = await load(id);
    if (!r || r.b.status !== "paid") return false;
    if (r.b.emailSentAt) return true;
    const { b } = r;
    const msg = renderConfirmation({
      ref: b.ref, firstName: b.firstName, room: r.room, bedType: b.bedType, breakfast: b.breakfast, checkIn: b.checkIn, checkOut: b.checkOut,
      guests: b.guests, total: b.total, offers: b.offers ?? undefined, extras: extrasText(b.extras?.price ? { ...b.extras, lines: [] } : b.extras) || undefined, receipt: receiptRows(b.extras, b.offers), policy: b.extras?.policy ? kindOf(b.extras.policy) : "flex", link: `${process.env.SITE_URL}/booking/${b.ref}`,
      checkInTime: process.env.CHECKIN_TIME || undefined, checkOutTime: process.env.CHECKOUT_TIME || undefined,
      phone: process.env.HOTEL_PHONE || undefined, email: process.env.HOTEL_EMAIL || undefined,
    });
    const ok = await send({ to: b.email, ...msg, key: `confirm-${b.id}-${Date.now() / 86_400_000 | 0}` });
    if (ok) await db.update(bookings).set({ emailSentAt: new Date() }).where(eq(bookings.id, id));
    return ok;
  } catch (e) { console.error(e); return false; }
}

// Short plain note to staff (optional: only if STAFF_NOTIFY_EMAIL is set).
export async function notifyStaff(id: string, headline: string) {
  try {
    const to = (process.env.STAFF_NOTIFY_EMAIL ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const r = to.length ? await load(id) : undefined;
    if (!r) return;
    const { b } = r;
    const lines = [headline, `Reference: ${b.ref}`, `Guest: ${b.firstName} ${b.lastName} (${b.email}${b.phone ? ", " + b.phone : ""})`, `Room: ${r.room}, ${stay(b.checkIn, b.checkOut)}, ${b.guests} guests`, `Total: ${etb(b.total)}`, `Open the dashboard: ${process.env.SITE_URL}/admin`];
    await send({ to, subject: `${headline} · ${b.ref}`, text: lines.join("\n"), html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">${lines.map(esc).join("<br>")}</div>`, key: `staff-${b.id}-${headline.length}-${Date.now() / 86_400_000 | 0}` });
  } catch (e) { console.error(e); }
}

// Staff note about a food order (needs STAFF_NOTIFY_EMAIL). The key stops retries sending it twice.
export async function notifyOrder(txRef: string, headline: string) {
  try {
    const to = (process.env.STAFF_NOTIFY_EMAIL ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const [o] = to.length ? await db.select().from(foodOrders).where(eq(foodOrders.txRef, txRef)) : [];
    if (!o) return;
    const lines = [headline, `Room (typed by guest): ${o.room}`, `Booking: ${o.ref}`, `Deliver: ${o.deliverAt.replace("T", " ")}${o.asap ? " (as soon as possible)" : ""}`, o.items.map((i) => `${i.qty} × ${i.name}`).join(", "), `Total: ${o.total ? etb(o.total) : "Included"}`, `Payment reference: ${o.txRef}`, `Open the orders: ${process.env.SITE_URL}/admin/orders`];
    await send({ to, subject: `${headline} · room ${o.room}`, text: lines.join("\n"), html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">${lines.map(esc).join("<br>")}</div>`, key: `${o.txRef}-${headline.length}` });
  } catch (e) { console.error(e); }
}

export async function sendPerkCode(to: string, code: string) {
  const text = `Your Sadis code is ${code}. It lasts 10 minutes. If you did not ask for it, you can ignore this email.`;
  const sent = await send({ to, subject: "Your Sadis code", text, html: `<p style="font-family:Arial,sans-serif;font-size:16px">${esc(text)}</p>`, key: `perk-${to}-${Date.now()}` });
  // On your own computer only, show the code so the flow can be tried without an email service.
  if (!sent && process.env.NODE_ENV !== "production") console.log(`Sadis code for ${to}: ${code}`);
}

export async function sendOffer(to: string, room: string, link: string, ref: string) {
  const text = `Your ${room} is now available and held for you for 6 hours. See the price and switch here: ${link}`;
  await send({ to, subject: `${room} is available · Sadis`, text, html: `<p style="font-family:Arial,sans-serif;font-size:16px">Your ${esc(room)} is now available and held for you for 6 hours.</p><p><a href="${esc(link)}">See the price and switch</a></p>`, key: `offer-${ref}` });
  if (process.env.NODE_ENV !== "production") console.log(`Offer for ${to}: ${link}`);
}

export async function sendUnavailable(to: string, m: { name: string; room: string; dates: string; ref: string; link: string }) {
  const lead = `We are very sorry: your ${m.room} for ${m.dates} is no longer available. This is our fault, not yours.`;
  const rule = `Choose another room at 15% off its price, paying or receiving only the difference, or take a full refund whatever rate you booked. Your link lasts 7 days. Booking ${m.ref}.`;
  const button = (href: string, label: string, dark: boolean) => `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 20px;border-radius:8px;border:1px solid #1C1B18;text-decoration:none;${dark ? "background:#1C1B18;color:#fff" : "color:#1C1B18"}">${label}</a>`;
  const sent = await send({
    to, subject: `About your booking ${m.ref} · Sadis`, key: `unavailable-${m.ref}-${Date.now()}`,
    text: `Dear ${m.name},\n\n${lead}\n\n${rule}\n\nChoose here: ${m.link}`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1C1B18"><h2 style="font-weight:normal">We are very sorry</h2><p>Dear ${esc(m.name)}, ${esc(lead)}</p><p>${button(m.link, "Choose another room, 15% off", true)}${button(`${m.link}&want=refund`, "Get a full refund", false)}</p><p style="font-size:13px">${esc(rule)}</p></div>`,
  });
  if (!sent && process.env.NODE_ENV !== "production") console.log(`Room unavailable link for ${to}: ${m.link}`);
  return sent || process.env.NODE_ENV !== "production";
}
