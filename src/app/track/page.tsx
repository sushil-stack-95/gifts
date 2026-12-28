"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, Search, Truck } from "lucide-react";

interface LookupOrder {
  orderRef: string;
  status: string;
  orderValueInr: number;
  courierName: string | null;
  awbNumber: string | null;
  createdAt: string;
}

export default function TrackOrderPage() {
  const [mode, setMode] = useState<"ref" | "contact">("ref");
  const [orderRef, setOrderRef] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<LookupOrder[] | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "ref" ? { orderRef } : { phone, email }),
      });
      const data = (await res.json()) as { orders?: LookupOrder[]; error?: string };
      if (!res.ok) throw new Error(data.error || "Lookup failed");
      setResults(data.orders || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not look up orders");
      setResults(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EFE6] px-3 py-1 text-xs font-semibold text-[#9A3412]">
          <Truck className="h-3.5 w-3.5" />
          Live AWB &amp; Order Recovery
        </span>
        <h1 className="font-serif text-4xl font-bold text-[#1C1917]">Track Your Custom Gift</h1>
        <p className="text-sm text-[#57534E]">
          Enter your order reference (<code>GC-...</code>) or recover your orders using your phone
          and email address.
        </p>
      </div>

      <div className="rounded-3xl border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("ref")}
            className={`rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
              mode === "ref"
                ? "bg-[#1C1917] text-white"
                : "border border-[#D6CFC4] text-[#44403C]"
            }`}
          >
            By Order Ref (GC-...)
          </button>
          <button
            type="button"
            onClick={() => setMode("contact")}
            className={`rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
              mode === "contact"
                ? "bg-[#1C1917] text-white"
                : "border border-[#D6CFC4] text-[#44403C]"
            }`}
          >
            Forgot Ref? Use Phone + Email
          </button>
        </div>

        <form onSubmit={handleLookup} className="space-y-3">
          {mode === "ref" ? (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
              <input
                required
                type="text"
                placeholder="e.g. GC-20261228-A1B2C3"
                value={orderRef}
                onChange={(e) => setOrderRef(e.target.value)}
                className="w-full rounded-xl border border-[#D6CFC4] py-3 pl-10 pr-4 font-mono text-sm focus:border-[#C2410C] focus:outline-none"
              />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                type="tel"
                placeholder="10-digit Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded-xl border border-[#D6CFC4] px-3.5 py-3 text-sm focus:border-[#C2410C] focus:outline-none"
              />
              <input
                required
                type="email"
                placeholder="Order Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-xl border border-[#D6CFC4] px-3.5 py-3 text-sm focus:border-[#C2410C] focus:outline-none"
              />
            </div>
          )}

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C2410C] px-6 py-3 text-sm font-semibold text-white hover:bg-[#9A3412] cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Find Order"}
          </button>
        </form>

        {results && (
          <div className="border-t border-[#F2ECE3] pt-4 space-y-3">
            {results.length === 0 ? (
              <p className="text-center text-xs text-[#78716C]">
                No matching orders found. Double-check your reference or phone/email.
              </p>
            ) : (
              results.map((ord) => (
                <Link
                  key={ord.orderRef}
                  href={`/orders/${encodeURIComponent(ord.orderRef)}`}
                  className="flex items-center justify-between rounded-2xl border border-[#E7E0D6] bg-[#FAF7F2] p-4 hover:border-[#C2410C] transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#C2410C]">
                        {ord.orderRef}
                      </span>
                      <span className="rounded-full bg-[#1C1917] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        {ord.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#57534E]">
                      ₹{ord.orderValueInr} • {ord.courierName || "Standard Courier"}
                      {ord.awbNumber ? ` • AWB: ${ord.awbNumber}` : ""}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#C2410C]" />
                </Link>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
