import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/auth";
import AdminNav from "./AdminNav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sadis staff", robots: { index: false, follow: false } };

export default async function Panel({ children }: { children: React.ReactNode }) {
  if (!(await currentStaff())) redirect("/admin/login");
  return (
    <div className="adm">
      <aside><div className="logo"><b>፮</b><i /><span>SADIS</span></div><AdminNav /></aside>
      <main>{children}</main>
    </div>
  );
}
