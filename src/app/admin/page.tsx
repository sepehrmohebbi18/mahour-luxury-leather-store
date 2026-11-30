import type { Metadata } from "next";
import AdminDashboard from "@/components/admin-dashboard";
import SubpageHeader from "@/components/subpage-header";

export const metadata: Metadata = { title: "مدیریت فروشگاه" };
export const dynamic = "force-dynamic";

export default function AdminPage() {
  return <><SubpageHeader /><AdminDashboard /></>;
}
