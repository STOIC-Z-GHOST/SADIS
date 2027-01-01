"use client";
import { useRouter } from "next/navigation";

export default function Erase({ id, who }: { id: string; who: string }) {
  const router = useRouter();
  async function erase() {
    if (!window.confirm(`Delete the personal details of ${who} from all their bookings? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/bookings/${id}/erase`, { method: "POST" });
    if (!res.ok) window.alert((await res.json().catch(() => ({}))).error ?? "Could not delete");
    router.refresh();
  }
  return <button className="mini" onClick={erase}>Delete guest data</button>;
}
