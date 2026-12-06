// frontend/src/app/components/MainLayoutClient.tsx
"use client";

import { usePathname } from "next/navigation";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import AdminToolbar from "@/app/components/AdminToolbar";
import SuspenseWrapper from "@/app/components/SuspenseWrapper";
import CookieConsentBanner from "@/app/components/CookieConsentBanner";
import { useAdmin } from "@/app/context/AdminContext";
import type { ProductType } from "@/types";

export default function MainLayoutClient({
  children,
  productTypes,
}: {
  children: React.ReactNode;
  productTypes: ProductType[];
}) {
  const pathname = usePathname();
  const { isAdmin } = useAdmin();
  const isDashboard = pathname?.startsWith("/dashboard");

  const showToolbar = isAdmin && !isDashboard;

  return (
    <>
      {showToolbar && <AdminToolbar />}

      <SuspenseWrapper />

      {!isDashboard && (
        <Header topOffset={showToolbar} productTypes={productTypes} />
      )}

      <main className={`flex-grow ${isDashboard ? "" : "pt-24 md:pt-28"}`}>
        {children}
      </main>

      {!isDashboard && <Footer productTypes={productTypes} />}

      <CookieConsentBanner />
    </>
  );
}