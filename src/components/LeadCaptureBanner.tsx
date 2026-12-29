"use client";

import React, { useState } from "react";
import { BellRing, CheckCircle2, Sparkles } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

export function LeadCaptureBanner({
  sourcePage = "/",
  heading = "Get Daily 70% Off Gift Deals & Festive Reminders",
  subtext = "Drop your WhatsApp number or email once — get curated Flipkart, Myntra & custom gift drop alerts before festive sales sell out.",
}: {
  sourcePage?: string;
  heading?: string;
  subtext?: string;
}) {
  const [contact, setContact] = useState("");
  const [interest, setInterest] = useState("DAILY_DEALS");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact, interest, sourcePage }),
      });
      const json = (await res.json()) as { error?: string; message?: string; channel?: string };
      if (!res.ok) {
        setError(json.error || "Unable to subscribe right now");
        return;
      }
      setSuccessMsg(json.message || "Subscribed for deal alerts!");
      setContact("");
      trackEvent("generate_lead", { channel: json.channel, interest, sourcePage });
    } catch {
      setError("Network error subscribing. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-3xl border border-[#DFCBB2] bg-gradient-to-br from-[#FFF7ED] via-[#FAF7F2] to-white p-6 sm:p-8 shadow-xs">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#FED7AA] px-3 py-1 text-[11px] font-semibold text-[#C2410C]">
            <BellRing className="h-3.5 w-3.5" /> Free Gift Alerts &amp; Price Drops
          </span>
          <h2 className="font-serif text-2xl font-bold text-[#1C1917]">{heading}</h2>
          <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">{subtext}</p>
        </div>

        <div className="w-full lg:max-w-md space-y-2.5">
          {successMsg ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-3 text-xs font-semibold text-emerald-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  required
                  type="text"
                  placeholder="10-digit WhatsApp or Email"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  className="flex-1 rounded-xl border border-[#D6CFC4] bg-white px-4 py-2.5 text-sm focus:border-[#C2410C] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#C2410C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#9A3412] disabled:opacity-60 transition-colors cursor-pointer shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {loading ? "Saving..." : "Join Free"}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#57534E]">
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name={`interest-${sourcePage}`}
                    checked={interest === "DAILY_DEALS"}
                    onChange={() => setInterest("DAILY_DEALS")}
                  />
                  Daily Deals
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name={`interest-${sourcePage}`}
                    checked={interest === "OCCASION_REMINDER"}
                    onChange={() => setInterest("OCCASION_REMINDER")}
                  />
                  Birthday &amp; Festive Reminders
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name={`interest-${sourcePage}`}
                    checked={interest === "BULK_GIFTING"}
                    onChange={() => setInterest("BULK_GIFTING")}
                  />
                  Corporate Bulk Offers
                </label>
              </div>
              {error && <p className="text-xs font-medium text-red-600">{error}</p>}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
