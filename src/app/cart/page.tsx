"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Gift,
  Loader2,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Star,
  Trash2,
  Truck,
} from "lucide-react";
import { GIFT_WRAP_PRICE_INR, useCart } from "@/lib/cart-context";

interface CourierQuote {
  courier_name: string;
  mode: string;
  price_inr: number;
  estimated_days: number;
  rating: number;
}

export default function CartPage() {
  const router = useRouter();
  const { items, totalCount, subtotalInr, giftWrapFeeInr, updateQuantity, removeItem, clearCart } =
    useCart();

  const [paymentMethod, setPaymentMethod] = useState<"prepaid" | "cod">("prepaid");
  const [pincode, setPincode] = useState("400001");
  const [courierRule, setCourierRule] = useState("cheapest");
  const [quotes, setQuotes] = useState<CourierQuote[]>([]);
  const [quotesDryRun, setQuotesDryRun] = useState(true);
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("Mumbai");
  const [state, setState] = useState("Maharashtra");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!/^\d{6}$/.test(pincode)) return;
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(
          `/api/couriers?pincode=${encodeURIComponent(pincode)}&payment_method=${paymentMethod}`
        );
        const data = (await res.json()) as {
          couriers?: CourierQuote[];
          dryRun?: boolean;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) {
          setQuoteError(data.error || "Unable to load courier quotes");
          setQuotes([]);
        } else {
          setQuoteError(null);
          setQuotes(data.couriers || []);
          setQuotesDryRun(Boolean(data.dryRun));
        }
      } catch (err) {
        if (!cancelled) {
          setQuoteError(err instanceof Error ? err.message : "Failed to load courier quotes");
        }
      } finally {
        if (!cancelled) setLoadingQuotes(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [pincode, paymentMethod]);

  const activeCourier: CourierQuote | undefined = (() => {
    if (!quotes.length) return undefined;
    if (courierRule === "fastest") {
      return [...quotes].sort((a, b) => a.estimated_days - b.estimated_days)[0];
    }
    if (courierRule === "best_rated") {
      return [...quotes].sort((a, b) => b.rating - a.rating)[0];
    }
    if (courierRule === "cheapest") {
      return [...quotes].sort((a, b) => a.price_inr - b.price_inr)[0];
    }
    return quotes.find((q) => q.courier_name === courierRule) || quotes[0];
  })();

  const shippingInr = activeCourier?.price_inr ?? 0;
  const grandTotalInr = subtotalInr + giftWrapFeeInr + shippingInr;
  const isBulkOrder = totalCount > 25;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentMethod,
          courierRule,
          customerName,
          customerPhone,
          customerEmail,
          shippingAddress: {
            line1,
            line2,
            city,
            state,
            pincode,
          },
          items: items.map((item) => ({
            sku: item.sku,
            quantity: item.quantity,
            customization: item.customization,
          })),
        }),
      });

      const data = (await res.json()) as {
        order?: { orderRef: string };
        error?: string;
        code?: string;
      };

      if (data.order?.orderRef) {
        clearCart();
        router.push(`/orders/${encodeURIComponent(data.order.orderRef)}`);
        return;
      }

      throw new Error(data.error || "Order submission failed");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not complete checkout");
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F3EDE3] text-[#C2410C]">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="font-serif text-3xl font-bold text-[#1C1917]">Your gift cart is empty</h1>
        <p className="text-sm text-[#57534E]">
          Design a personalized mug, 100% cotton tee, or laser-engraved keepsake in our live
          customizer studio.
        </p>
        <Link
          href="/#catalog"
          className="inline-flex items-center gap-2 rounded-full bg-[#C2410C] px-6 py-3 text-sm font-semibold text-white hover:bg-[#9A3412]"
        >
          Browse Gift Catalog
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C2410C]">
            Checkout & Live Courier Quotes
          </p>
          <h1 className="font-serif text-3xl font-bold text-[#1C1917]">
            Review Custom Gifts ({totalCount})
          </h1>
        </div>
        <Link href="/#catalog" className="text-xs font-semibold text-[#C2410C] hover:underline">
          + Customize another gift
        </Link>
      </div>

      {isBulkOrder && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#92400E]">
          <AlertTriangle className="h-5 w-5 shrink-0 text-[#D97706]" />
          <div>
            <p className="font-semibold">
              Corporate Bulk Order Detected ({totalCount} pieces &gt; 25-piece API threshold)
            </p>
            <p className="mt-0.5">
              Merch Factory triggers <code>422 BULK_ORDER_NEEDS_REVIEW</code> above 25 items.
              Submitting this form routes your order safely for priority bulk review without
              deducting payment upfront.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Cart Items + Live Pincode Courier Quotes */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#E7E0D6] bg-white p-5 shadow-2xs flex flex-col sm:flex-row gap-4 justify-between"
              >
                <div className="flex gap-4">
                  <div
                    className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-[#E7E0D6] overflow-hidden"
                    style={{ backgroundColor: item.colorHex || "#FAF7F2" }}
                  >
                    {item.customization.photoUrl ? (
                      <Image
                        src={item.customization.photoUrl}
                        alt={item.productName}
                        width={80}
                        height={80}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Gift className="h-7 w-7 text-[#C2410C]" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-serif text-base font-bold text-[#1C1917]">
                      {item.productName}
                    </h3>
                    <p className="text-xs text-[#57534E]">
                      {item.variantLabel} • <span className="font-mono">{item.sku}</span>
                    </p>
                    <p className="text-xs text-[#44403C]">
                      Name: <strong>{item.customization.customName || "—"}</strong>
                      {item.customization.quote ? ` • "${item.customization.quote}"` : ""}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                      <span className="rounded-full bg-[#FAF7F2] border border-[#E7E0D6] px-2.5 py-0.5 font-mono text-[#57534E]">
                        {item.customization.printReadySpec}
                      </span>
                      {item.customization.giftWrap && (
                        <span className="rounded-full bg-[#FFF7ED] px-2.5 py-0.5 font-semibold text-[#C2410C]">
                          + Gift Wrap (₹{GIFT_WRAP_PRICE_INR})
                        </span>
                      )}
                      {item.customization.greetingCardMessage && (
                        <span className="rounded-full bg-[#F5EFE6] px-2.5 py-0.5 text-[#57534E]">
                          Greeting Card Included
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                  <span className="font-serif text-lg font-bold text-[#1C1917]">
                    ₹
                    {(item.unitPriceInr + (item.customization.giftWrap ? GIFT_WRAP_PRICE_INR : 0)) *
                      item.quantity}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-full border border-[#D6CFC4]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="px-2.5 py-1 text-xs font-bold cursor-pointer"
                      >
                        −
                      </button>
                      <span className="px-2 text-xs font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="px-2.5 py-1 text-xs font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label="Remove item"
                      className="rounded-full p-1.5 text-[#78716C] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Live Merch Factory Courier Quotes */}
          <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-bold text-[#1C1917] flex items-center gap-2">
                <Truck className="h-5 w-5 text-[#C2410C]" />
                Live Courier Quote Lookup
              </h2>
              {quotesDryRun && (
                <span className="rounded-full bg-[#F3EDE3] px-2.5 py-1 font-mono text-[11px] text-[#78716C]">
                  DRY-RUN QUOTE MODE
                </span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Delivery Pincode (6 digits)
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => {
                      const nextPin = e.target.value.replace(/\D/g, "");
                      setPincode(nextPin);
                      if (/^\d{6}$/.test(nextPin)) {
                        setLoadingQuotes(true);
                        setQuoteError(null);
                      } else {
                        setQuotes([]);
                        setQuoteError("Enter a valid 6-digit Indian pincode for live courier rates.");
                      }
                    }}
                    className="w-full rounded-xl border border-[#D6CFC4] py-2 pl-9 pr-3 font-mono text-sm focus:border-[#C2410C] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => {
                    setPaymentMethod(e.target.value as "prepaid" | "cod");
                    if (/^\d{6}$/.test(pincode)) setLoadingQuotes(true);
                  }}
                  className="w-full rounded-xl border border-[#D6CFC4] bg-white px-3 py-2 text-sm focus:border-[#C2410C] focus:outline-none"
                >
                  <option value="prepaid">Prepaid (UPI / Card)</option>
                  <option value="cod">Cash on Delivery (COD)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Courier Routing Rule
                </label>
                <select
                  value={courierRule}
                  onChange={(e) => setCourierRule(e.target.value)}
                  className="w-full rounded-xl border border-[#D6CFC4] bg-white px-3 py-2 text-sm focus:border-[#C2410C] focus:outline-none"
                >
                  <option value="cheapest">Rule: Cheapest</option>
                  <option value="fastest">Rule: Fastest</option>
                  <option value="best_rated">Rule: Best Rated</option>
                  {quotes.map((q) => (
                    <option key={q.courier_name} value={q.courier_name}>
                      Partner: {q.courier_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loadingQuotes && (
              <p className="flex items-center gap-2 text-xs text-[#78716C]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Querying GST-inclusive rates from Merch Factory...
              </p>
            )}

            {quoteError && <p className="text-xs font-medium text-red-600">{quoteError}</p>}

            {quotes.length > 0 && (
              <div className="grid gap-2.5 sm:grid-cols-3">
                {quotes.map((q) => {
                  const isSelected = activeCourier?.courier_name === q.courier_name;
                  return (
                    <button
                      key={q.courier_name}
                      type="button"
                      onClick={() => setCourierRule(q.courier_name)}
                      className={`rounded-xl border p-3 text-left text-xs transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#C2410C] bg-[#FFF7ED] ring-1 ring-[#C2410C]"
                          : "border-[#E7E0D6] bg-[#FAF7F2]"
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold text-[#1C1917]">
                        <span>{q.courier_name}</span>
                        <span>₹{q.price_inr}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[#57534E]">
                        <span>
                          {q.mode} • {q.estimated_days}d
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          {q.rating}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Shipping Details & Checkout */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handlePlaceOrder}
            className="rounded-3xl border border-[#E7E0D6] bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="font-serif text-xl font-bold text-[#1C1917]">
              Shipping & Order Confirmation
            </h2>

            <div className="grid gap-3">
              <input
                required
                type="text"
                placeholder="Recipient Full Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-xl border border-[#D6CFC4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:outline-none"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  type="tel"
                  placeholder="10-digit WhatsApp / Phone"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#D6CFC4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:outline-none"
                />
                <input
                  required
                  type="email"
                  placeholder="Email for Tracking Updates"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#D6CFC4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:outline-none"
                />
              </div>
              <input
                required
                type="text"
                placeholder="Address Line 1 (Flat, Building, Street)"
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                className="w-full rounded-xl border border-[#D6CFC4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Address Line 2 / Landmark (Optional)"
                value={line2}
                onChange={(e) => setLine2(e.target.value)}
                className="w-full rounded-xl border border-[#D6CFC4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:outline-none"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  type="text"
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-[#D6CFC4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:outline-none"
                />
                <input
                  required
                  type="text"
                  placeholder="State"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full rounded-xl border border-[#D6CFC4] px-3.5 py-2.5 text-sm focus:border-[#C2410C] focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-[#F2ECE3] pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-[#57534E]">
                <span>Gift Items Subtotal</span>
                <span>₹{subtotalInr}</span>
              </div>
              <div className="flex justify-between text-[#57534E]">
                <span>Premium Gift Wrapping</span>
                <span>₹{giftWrapFeeInr}</span>
              </div>
              <div className="flex justify-between text-[#57534E]">
                <span>
                  Courier ({activeCourier?.courier_name || courierRule}, GST incl.)
                </span>
                <span>₹{shippingInr}</span>
              </div>
              <div className="flex justify-between border-t border-[#E7E0D6] pt-2.5 font-serif text-xl font-bold text-[#1C1917]">
                <span>Total Payable</span>
                <span>₹{grandTotalInr}</span>
              </div>
            </div>

            {submitError && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C2410C] px-6 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-[#9A3412] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting Idempotent Order...
                </>
              ) : isBulkOrder ? (
                <>Submit Corporate Bulk Review</>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  {paymentMethod === "prepaid"
                    ? `Confirm & Pay ₹${grandTotalInr}`
                    : `Place COD Order (₹${grandTotalInr})`}
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-4 text-[11px] text-[#78716C] pt-1">
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#047857]" />
                Idempotent order_ref
              </span>
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" />
                3-Point QC Protected
              </span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
