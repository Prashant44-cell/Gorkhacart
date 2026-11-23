import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create an Account | Gorkhacart Nepal 🇳🇵",
  description: "Join Nepal's trusted shopping platform. Enjoy fast delivery across 77 districts, exclusive discounts, and authentic Nepali products.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
