"use client";
export default function Buttons({ id, kind, status }: { id: number; kind: string; status: string }) {
  if (status !== "new") return null;
  const set = async (next: string) => {
    const res = await fetch(`/api/admin/requests/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) });
    if (res.ok) location.reload(); else alert("Could not save. Sign in again and retry.");
  };
  if (kind === "refund") return <button className="more" onClick={() => set("done")}>Mark refunded</button>;
  return <><button className="more" onClick={() => set("confirmed")}>Confirm</button><button className="more" onClick={() => set("declined")}>Decline</button></>;
}
