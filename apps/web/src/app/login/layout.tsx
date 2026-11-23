import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login to Your Account | Gorkhacart Nepal 🇳🇵",
  description: "Sign in to track orders, manage your wishlist, and enjoy seamless shopping across all 77 districts of Nepal on Gorkhacart.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
