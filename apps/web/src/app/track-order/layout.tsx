import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Track Your Order Online | Gorkhacart Nepal 🇳🇵",
  description: "Track live parcel dispatch and courier delivery status across Kathmandu, Pokhara, and all 77 districts of Nepal using your Gorkhacart order ID.",
  alternates: {
    canonical: "/track-order",
  },
};

export default function TrackOrderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
