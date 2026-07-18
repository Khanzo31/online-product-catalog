// frontend/src/app/components/GoogleAnalytics.tsx
"use client";

import { useEffect, useState } from "react";
import { GoogleAnalytics as NextGoogleAnalytics } from "@next/third-parties/google";

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID;

export default function GoogleAnalytics() {
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    // 1. Check current status on initial load
    const checkConsent = () => {
      const consent = localStorage.getItem("cookie_consent_status");
      setHasConsent(consent === "accepted");
    };

    checkConsent();

    // 2. Listen for changes specifically from our Cookie Banner
    const handleConsentChange = () => {
      checkConsent();
    };

    window.addEventListener("cookie_consent_updated", handleConsentChange);

    return () => {
      window.removeEventListener("cookie_consent_updated", handleConsentChange);
    };
  }, []);

  if (!GA_MEASUREMENT_ID || !hasConsent) {
    return null;
  }

  return <NextGoogleAnalytics gaId={GA_MEASUREMENT_ID} />;
}
