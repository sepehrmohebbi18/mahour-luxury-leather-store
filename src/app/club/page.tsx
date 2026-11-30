import type { Metadata } from "next";
import LoyaltyPage from "@/components/loyalty-page";
import SubpageHeader from "@/components/subpage-header";

export const metadata: Metadata = { title: "باشگاه مشتریان" };

export default function ClubPage() {
  return <><SubpageHeader /><LoyaltyPage /></>;
}
