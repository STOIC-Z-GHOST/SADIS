import { NextResponse } from "next/server";
import { db } from "@/db";
import { orderedRoomTypes } from "@/lib/data";
import { infoOf } from "@/lib/room-info";

export const dynamic = "force-dynamic";

// Guest limits per room, so checkout can check a group the same way the server does.
export async function GET() {
  const rooms = await orderedRoomTypes(db);
  return NextResponse.json(Object.fromEntries(rooms.map((r) => [r.slug, infoOf(r)])));
}
