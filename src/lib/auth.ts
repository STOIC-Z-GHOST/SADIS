import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const COOKIE = "sadis_staff";
const TTL = 12 * 3600; // seconds

const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters)");
  return s;
};
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

export const sessionCookie = (staffId: number) => {
  const p = `${staffId}.${Math.floor(Date.now() / 1000) + TTL}`;
  return { name: COOKIE, value: `${p}.${sign(p)}`, options: { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: TTL } };
};

export async function currentStaff(): Promise<number | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  const [id, exp, mac] = (v ?? "").split(".");
  if (!id || !exp || !mac) return null;
  const want = Buffer.from(sign(`${id}.${exp}`)), got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got) || Number(exp) < Date.now() / 1000) return null;
  return Number(id);
}

// Mutating admin requests must come from our own pages.
export const sameOrigin = (req: Request) => {
  const o = req.headers.get("origin");
  return !!o && new URL(o).host === req.headers.get("host");
};

// Returns an error Response, or null when the caller is signed-in staff on our own origin.
export async function guard(req: Request) {
  if (req.method !== "GET" && !sameOrigin(req)) return new Response("Bad origin", { status: 403 });
  return (await currentStaff()) ? null : new Response("Unauthorized", { status: 401 });
}
