import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { accountContext } from "@/lib/catalog";
import { getDashboard } from "@/lib/dashboard";
import { ProfileHeader } from "@/components/dashboard/profile-header";
import { ProfileTabs } from "@/components/dashboard/profile-tabs";
import { ProfileSidebar } from "@/components/dashboard/profile-sidebar";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const data = await getDashboard(client, user);
  return <div className="dash-layout">
    <div className="dash-main">
      <ProfileHeader data={data} />
      <ProfileTabs data={data} />
    </div>
    <ProfileSidebar data={data} />
  </div>;
}
