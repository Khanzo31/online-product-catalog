// frontend/src/app/favorites/layout.tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your Favorites",
  description: "View your saved favorite items from the AlpialCanada catalog.",
  alternates: {
    canonical: "/favorites",
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function FavoritesLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}