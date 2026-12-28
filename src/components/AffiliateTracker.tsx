"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { normalizeAffiliateCode } from "@/lib/affiliate";

export const REF_STORAGE_KEY = "vibears_ref_code";

export function AffiliateTracker() {
  const searchParams = useSearchParams();
  const refParam = searchParams.get("ref") ?? searchParams.get("affiliate");

  useEffect(() => {
    const code = normalizeAffiliateCode(refParam);
    if (!code) return;

    try {
      window.localStorage.setItem(REF_STORAGE_KEY, code);
      document.cookie = `vibears_ref=${encodeURIComponent(code)}; path=/; max-age=2592000; SameSite=Lax`;

      const sessionFlag = `vibears_ref_tracked_${code}`;
      if (!window.sessionStorage.getItem(sessionFlag)) {
        window.sessionStorage.setItem(sessionFlag, "1");
        void fetch("/api/affiliates/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        }).catch(() => {});
      }
    } catch {
      // Ignore storage failures in strict private browsing modes
    }
  }, [refParam]);

  return null;
}
