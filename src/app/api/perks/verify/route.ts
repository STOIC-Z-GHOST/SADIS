import { NextResponse } from "next/server";
import { z } from "zod";
import { checkCode } from "@/lib/elite";

export async function POST(req: Request) {
  const b = z.object({ email: z.string().email().max(120), code: z.string().regex(/^\d{6}$/) }).safeParse(await req.json().catch(() => null));
  const token = b.success ? await checkCode(b.data.email, b.data.code) : null;
  return token ? NextResponse.json({ token }) : NextResponse.json({ error: "That code did not work. Check it, or ask for a new one." }, { status: 400 });
}
