import { createHmac, timingSafeEqual } from "crypto";

const BASE = "https://api.chapa.co/v1";
const auth = () => ({ Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}`, "Content-Type": "application/json" });

// Chapa wants local numbers like 09XXXXXXXX / 07XXXXXXXX; send nothing rather than an invalid one.
const phone = (p?: string) => {
  const n = (p ?? "").replace(/[\s-]/g, "").replace(/^\+251/, "0");
  return /^0[79]\d{8}$/.test(n) ? n : undefined;
};

export async function initialize(p: { amount: number; email: string; firstName: string; lastName: string; phone?: string; txRef: string; ref: string; returnPath?: string; description?: string }) {
  const site = process.env.SITE_URL!;
  const res = await fetch(`${BASE}/transaction/initialize`, {
    method: "POST",
    headers: auth(),
    body: JSON.stringify({
      amount: String(p.amount), currency: "ETB", email: p.email, first_name: p.firstName, last_name: p.lastName,
      phone_number: phone(p.phone), tx_ref: p.txRef,
      callback_url: `${site}/api/chapa/webhook`, return_url: `${site}${p.returnPath ?? `/booking/${p.ref}`}`,
      customization: { title: "Sadis", description: p.description ?? `Booking ${p.ref}` },
    }),
  });
  const json = await res.json().catch(() => ({}));
  const url = json?.data?.checkout_url;
  if (!res.ok || !url) throw new Error(`Chapa initialize failed: ${JSON.stringify(json?.message ?? res.status)}`);
  return url as string;
}

export async function verify(txRef: string) {
  const res = await fetch(`${BASE}/transaction/verify/${encodeURIComponent(txRef)}`, { headers: auth(), cache: "no-store" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) return { status: "failed", amount: 0, currency: "" };
  return { status: String(json.data?.status ?? json.status), amount: Number(json.data?.amount), currency: String(json.data?.currency) };
}

// Chapa signs the raw body (HMAC SHA256). Accept either signature header, with the webhook secret or the secret key.
export function validSignature(raw: string, headers: Headers) {
  const sig = headers.get("x-chapa-signature") ?? headers.get("chapa-signature");
  const secret = process.env.CHAPA_WEBHOOK_SECRET || process.env.CHAPA_SECRET_KEY;
  if (!sig || !secret) return false;
  const want = createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(sig), b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}
