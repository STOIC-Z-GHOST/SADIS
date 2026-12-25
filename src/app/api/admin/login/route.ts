import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { staff } from "@/db/schema";
import { checkPassword, hashPassword } from "@/lib/password";
import { sameOrigin, sessionCookie } from "@/lib/auth";

// Best-effort throttle (per server instance): 5 failures per 10 minutes per email.
const fails = new Map<string, { n: number; t: number }>();
const DUMMY = hashPassword("not-a-real-password"); // keeps timing similar for unknown emails

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Bad origin", { status: 403 });
  const p = z.object({ email: z.string().email().max(120), password: z.string().min(1).max(200) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Enter your email and password" }, { status: 400 });
  const email = p.data.email.toLowerCase();
  const f = fails.get(email);
  if (f && Date.now() - f.t < 600_000 && f.n >= 5) return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  const [u] = await db.select().from(staff).where(eq(staff.email, email));
  const ok = checkPassword(p.data.password, u?.passwordHash ?? DUMMY) && !!u;
  if (!ok) {
    fails.set(email, { n: f && Date.now() - f.t < 600_000 ? f.n + 1 : 1, t: Date.now() });
    return NextResponse.json({ error: "Wrong email or password" }, { status: 401 });
  }
  fails.delete(email);
  const c = sessionCookie(u.id);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(c.name, c.value, c.options);
  return res;
}
