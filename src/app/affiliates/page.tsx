"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Copy,
  Check,
  TrendingUp,
  Gift,
  Wallet,
  MousePointerClick,
  ArrowRight,
  Search,
} from "lucide-react";

type PartnerOrder = {
  orderNumber: string;
  customerName: string;
  orderValueInr: number;
  discountInr: number;
  commissionInr: number;
  commissionStatus: string;
  status: string;
  createdAt: string;
};

type PartnerPayout = {
  id: string;
  amountInr: number;
  referenceNote: string;
  createdAt: string;
};

type PartnerStats = {
  affiliate: {
    name: string;
    email: string;
    code: string;
    commissionPercent: number;
    discountPercent: number;
    active: boolean;
    totalClicks: number;
    totalPaidInr: number;
    upiId: string | null;
    shareLink: string;
  };
  metrics: {
    totalOrders: number;
    pendingCommissionInr: number;
    approvedCommissionInr: number;
    totalEarnedInr: number;
    balanceDueInr: number;
  };
  orders: PartnerOrder[];
  payouts: PartnerPayout[];
};

export default function AffiliatesPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [desiredCode, setDesiredCode] = useState("");
  const [upiId, setUpiId] = useState("");
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinedResult, setJoinedResult] = useState<{
    code: string;
    shareLink: string;
    commissionPercent: number;
    discountPercent: number;
  } | null>(null);

  const [lookupCode, setLookupCode] = useState("");
  const [lookupEmail, setLookupEmail] = useState("");
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [stats, setStats] = useState<PartnerStats | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setJoinLoading(true);
    setJoinError(null);
    try {
      const res = await fetch("/api/affiliates/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          code: desiredCode,
          upiId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setJoinError(data.error ?? "Unable to create affiliate code");
        return;
      }
      setJoinedResult({
        code: data.affiliate.code,
        shareLink: data.shareLink,
        commissionPercent: data.affiliate.commissionPercent,
        discountPercent: data.affiliate.discountPercent,
      });
      setLookupCode(data.affiliate.code);
      setLookupEmail(data.affiliate.email);
    } catch {
      setJoinError("Network error creating partner account");
    } finally {
      setJoinLoading(false);
    }
  }

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setStatsLoading(true);
    setStatsError(null);
    try {
      const res = await fetch("/api/affiliates/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: lookupCode, email: lookupEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatsError(data.error ?? "Partner record not found");
        setStats(null);
        return;
      }
      setStats(data);
    } catch {
      setStatsError("Failed to fetch partner dashboard");
    } finally {
      setStatsLoading(false);
    }
  }

  async function copyShareLink(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="max-w-3xl space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C2410C]/10 px-3 py-1 text-xs font-semibold text-[#C2410C]">
          <Sparkles className="w-3.5 h-3.5" /> Creator &amp; Affiliate Partner Program
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1C1917] tracking-tight">
          Earn 10% on every custom gift you inspire.
        </h1>
        <p className="text-base text-[#57534E] leading-relaxed">
          Get your personal <span className="font-mono font-semibold text-[#1C1917]">?ref=CODE</span> link in 30 seconds.
          Your followers get an instant <span className="font-semibold text-[#1C1917]">5% discount</span> in the cart,
          and you earn <span className="font-semibold text-[#1C1917]">10% commission</span> automatically on every delivered order.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-3xl bg-white border border-[#E7E5E4] p-6 space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-[#FFF7ED] text-[#C2410C] flex items-center justify-center">
            <MousePointerClick className="w-5 h-5" />
          </div>
          <h2 className="font-serif text-lg font-bold text-[#1C1917]">30-Day Referral Cookie</h2>
          <p className="text-xs text-[#57534E] leading-relaxed">
            Anyone opening your link keeps your referral tag in local storage &amp; cookies for 30 days through customizer and checkout.
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-[#E7E5E4] p-6 space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
            <Gift className="w-5 h-5" />
          </div>
          <h2 className="font-serif text-lg font-bold text-[#1C1917]">5% Buyer Discount</h2>
          <p className="text-xs text-[#57534E] leading-relaxed">
            Visitors using your link or entering your code in Cart unlock an instant 5% off on all mugs, tees, plaques, and canvas frames.
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-[#E7E5E4] p-6 space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <h2 className="font-serif text-lg font-bold text-[#1C1917]">Weekly UPI Payouts</h2>
          <p className="text-xs text-[#57534E] leading-relaxed">
            Commissions approve once Merch Factory or Qikink marks delivery complete. Track pending, approved, and paid INR live below.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <section className="rounded-3xl bg-white border border-[#E7E5E4] p-6 sm:p-8 shadow-sm space-y-5">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#1C1917]">Join as a Partner</h2>
            <p className="text-xs text-[#57534E] mt-1">
              Instant code activation — share your link on Instagram Reels, YouTube, or WhatsApp right away.
            </p>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1">Full Name / Handle *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Riya Sharma"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="riya@creators.in"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1">WhatsApp / Phone *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1">Desired Promo Code (optional)</label>
                <input
                  type="text"
                  value={desiredCode}
                  onChange={(e) => setDesiredCode(e.target.value.toUpperCase())}
                  placeholder="RIYA10"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">UPI ID for Payouts (optional)</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="riya@okaxis"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30"
              />
            </div>

            {joinError && (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs text-[#B91C1C]">
                {joinError}
              </div>
            )}

            <button
              type="submit"
              disabled={joinLoading}
              className="w-full py-3 rounded-xl bg-[#C2410C] text-white text-sm font-semibold hover:bg-[#9A3412] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {joinLoading ? "Creating Your Code..." : "Generate My Affiliate Link"}
            </button>
          </form>

          {joinedResult && (
            <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 space-y-2">
              <p className="text-xs font-semibold text-[#065F46]">
                Partner Code Activated: <span className="font-mono">{joinedResult.code}</span> ({joinedResult.commissionPercent}% commission / {joinedResult.discountPercent}% buyer discount)
              </p>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={joinedResult.shareLink}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-[#A7F3D0] text-xs font-mono text-[#1C1917]"
                />
                <button
                  type="button"
                  onClick={() => copyShareLink(joinedResult.shareLink)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857] cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedLink ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-white border border-[#E7E5E4] p-6 sm:p-8 shadow-sm space-y-5">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#1C1917]">Partner Earnings Dashboard</h2>
            <p className="text-xs text-[#57534E] mt-1">
              Enter your partner code and email to inspect real-time clicks, referred orders, and payouts.
            </p>
          </div>

          <form onSubmit={handleLookup} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input
              type="text"
              required
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
              placeholder="Code (e.g. RIYA10)"
              className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30"
            />
            <input
              type="email"
              required
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              placeholder="Partner email"
              className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/30"
            />
            <button
              type="submit"
              disabled={statsLoading}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1917] text-white text-sm font-semibold hover:bg-[#292524] transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              {statsLoading ? "..." : "View"}
            </button>
          </form>

          {statsError && (
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs text-[#B91C1C]">
              {statsError}
            </div>
          )}

          {stats ? (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#E7E5E4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#1C1917]">
                    {stats.affiliate.name}{" "}
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-white border border-[#E7E5E4]">
                      {stats.affiliate.code}
                    </span>
                  </p>
                  <p className="text-xs text-[#57534E] font-mono mt-1">{stats.affiliate.shareLink}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyShareLink(stats.affiliate.shareLink)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E7E5E4] bg-white text-xs font-semibold hover:bg-[#F5F5F4] cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy Share Link
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-[#E7E5E4] p-3.5">
                  <p className="text-[11px] text-[#78716C]">Clicks</p>
                  <p className="font-serif text-xl font-bold text-[#1C1917]">{stats.affiliate.totalClicks}</p>
                </div>
                <div className="rounded-2xl border border-[#E7E5E4] p-3.5">
                  <p className="text-[11px] text-[#78716C]">Orders</p>
                  <p className="font-serif text-xl font-bold text-[#1C1917]">{stats.metrics.totalOrders}</p>
                </div>
                <div className="rounded-2xl border border-[#E7E5E4] p-3.5">
                  <p className="text-[11px] text-[#78716C]">Total Earned</p>
                  <p className="font-serif text-xl font-bold text-[#059669]">₹{stats.metrics.totalEarnedInr}</p>
                </div>
                <div className="rounded-2xl border border-[#E7E5E4] p-3.5">
                  <p className="text-[11px] text-[#78716C]">Balance Due</p>
                  <p className="font-serif text-xl font-bold text-[#C2410C]">₹{stats.metrics.balanceDueInr}</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                  Recent Referred Orders ({stats.orders.length})
                </p>
                {stats.orders.length === 0 ? (
                  <p className="text-xs text-[#78716C] py-3">
                    No referred orders yet. Share your link with a 5% buyer discount to start earning!
                  </p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {stats.orders.map((order) => (
                      <div
                        key={order.orderNumber}
                        className="rounded-xl border border-[#E7E5E4] px-3.5 py-2.5 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#1C1917]">
                            #{order.orderNumber} · ₹{order.orderValueInr}
                          </p>
                          <p className="text-[11px] text-[#78716C]">
                            Order {order.status} · {new Date(order.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-[#059669]">+₹{order.commissionInr}</p>
                          <p className="text-[11px] text-[#78716C]">{order.commissionStatus}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {stats.payouts.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                    Recorded Payouts
                  </p>
                  <div className="space-y-1.5">
                    {stats.payouts.map((payout) => (
                      <div
                        key={payout.id}
                        className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2 flex items-center justify-between text-xs"
                      >
                        <span className="font-medium text-[#065F46]">{payout.referenceNote}</span>
                        <span className="font-bold text-[#059669]">₹{payout.amountInr}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-[#FAF7F2] border border-dashed border-[#D6D3D1] p-6 text-center space-y-2">
              <TrendingUp className="w-6 h-6 text-[#C2410C] mx-auto" />
              <p className="text-xs text-[#57534E]">
                Already registered? Enter your code and email above to view live click-to-order conversions.
              </p>
              <Link
                href="/catalog"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] hover:underline"
              >
                Browse Gift Catalog to Promote <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
