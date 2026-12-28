import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Creator & Affiliate Partner Program — Earn 10% Commission",
  description:
    "Join the Vibears Gifts Affiliate Program. Share custom personalized gift links with 5% buyer discount and earn 10% commission on delivered orders.",
  alternates: {
    canonical: "/affiliates",
  },
};

export default function AffiliatesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
