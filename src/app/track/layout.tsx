import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Track Your Custom Gift Order & AWB | Vibears Gifts",
  description:
    "Track your Vibears Gifts order live with your Order Ref (GC-...) or recover your order using your phone number and email.",
  alternates: { canonical: "/track" },
};

export default function TrackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
