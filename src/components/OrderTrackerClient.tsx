"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Bell,
  Camera,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Package,
  RefreshCw,
  ShieldAlert,
  Truck,
  XCircle,
} from "lucide-react";

export interface OrderViewData {
  id: string;
  orderRef: string;
  mfOrderId: string | null;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotalInr: number;
  giftWrapFeeInr: number;
  shippingInr: number;
  orderValueInr: number;
  courierRule: string;
  courierName: string | null;
  awbNumber: string | null;
  trackingUrl: string | null;
  estimatedDays: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddressJson: string;
  isBulkReview: boolean;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    sku: string;
    productName: string;
    variantLabel: string;
    quantity: number;
    unitPriceInr: number;
    customizationJson: string;
  }>;
  notifications: Array<{
    id: string;
    channel: string;
    recipient: string;
    subject: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
  returnRequests: Array<{
    id: string;
    reason: string;
    notes: string;
    damagePhotoUrlsJson: string;
    status: string;
    createdAt: string;
  }>;
}

const TIMELINE_STAGES = [
  { key: "JOB_CARD", label: "Job Card Created", desc: "Idempotent order_ref locked" },
  { key: "DESIGN_VERIFICATION", label: "Design Verification", desc: "300 DPI & print-area check" },
  { key: "PRINTING", label: "Printing & 3-Point QC", desc: "Color, alignment & finishing" },
  { key: "SHIPPED", label: "Dispatched (AWB Synced)", desc: "Courier tracking active" },
  { key: "DELIVERED", label: "Delivered", desc: "Branded gift box received" },
];

function getStageIndex(status: string): number {
  const s = status.toUpperCase();
  if (s === "DELIVERED") return 4;
  if (s === "SHIPPED") return 3;
  if (s === "PROCESSING") return 2;
  if (s === "PAID" || s === "FULFILLMENT_QUEUED") return 0;
  return 0;
}

export function OrderTrackerClient({
  initialOrder,
  dryRunEnabled,
}: {
  initialOrder: OrderViewData;
  dryRunEnabled: boolean;
}) {
  const [order, setOrder] = useState<OrderViewData>(initialOrder);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const [damageReason, setDamageReason] = useState("Transit breakage / cracked ceramic");
  const [damageNotes, setDamageNotes] = useState("");
  const [damagePhotos, setDamagePhotos] = useState<string[]>([]);
  const [uploadingDamage, setUploadingDamage] = useState(false);

  const address = JSON.parse(order.shippingAddressJson) as {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };

  const activeStage = getStageIndex(order.status);
  const canCancel = !["SHIPPED", "DELIVERED", "CANCELLED"].includes(order.status.toUpperCase());

  const refreshOrder = async () => {
    setBusyAction("refresh");
    setActionMsg(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.orderRef)}`);
      const data = (await res.json()) as { order?: OrderViewData };
      if (data.order) setOrder(data.order);
    } finally {
      setBusyAction(null);
    }
  };

  const handleCancelOrder = async () => {
    setBusyAction("cancel");
    setActionMsg(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.orderRef)}/cancel`, {
        method: "POST",
      });
      const data = (await res.json()) as { order?: OrderViewData; error?: string };
      if (!res.ok) throw new Error(data.error || "Cancel failed");
      if (data.order) setOrder(data.order);
      setActionMsg("Order cancelled before dispatch.");
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "Could not cancel order");
    } finally {
      setBusyAction(null);
    }
  };

  const handleSimulateWebhook = async (stage: "shipped" | "delivered") => {
    setBusyAction(stage);
    setActionMsg(null);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(order.orderRef)}/simulate-webhook`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stage }),
        }
      );
      const data = (await res.json()) as { order?: OrderViewData; error?: string };
      if (!res.ok) throw new Error(data.error || "Webhook simulation failed");
      if (data.order) setOrder(data.order);
      setActionMsg(`Signed HMAC webhook (${stage}) processed & AWB/notifications updated.`);
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "Simulation error");
    } finally {
      setBusyAction(null);
    }
  };

  const handleDamagePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDamage(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("purpose", "damage");
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const data = (await res.json()) as { url?: string };
      if (res.ok && data.url) {
        setDamagePhotos((prev) => [...prev, data.url!]);
      }
    } finally {
      setUploadingDamage(false);
    }
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction("return");
    setActionMsg(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.orderRef)}/returns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: damageReason,
          notes: damageNotes,
          damagePhotoUrls: damagePhotos,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Return submission failed");
      setDamageNotes("");
      setDamagePhotos([]);
      await refreshOrder();
      setActionMsg("Damage claim submitted with photos. Replacement review triggered.");
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "Return claim failed");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header Banner */}
      <div className="rounded-3xl border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-xs flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#C2410C]">
              {order.orderRef}
            </span>
            <span className="rounded-full bg-[#1C1917] px-3 py-0.5 text-xs font-semibold text-white">
              {order.status}
            </span>
            <span className="rounded-full bg-[#F3EDE3] px-3 py-0.5 text-xs font-medium text-[#44403C]">
              {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
            </span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-bold text-[#1C1917]">
            Order & Production Tracker
          </h1>
          <p className="mt-1 text-xs text-[#78716C]">
            Recipient: {order.customerName} • {address.city}, {address.state} {address.pincode}
            {order.mfOrderId ? ` • Merch Factory ID: ${order.mfOrderId}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={refreshOrder}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC4] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busyAction === "refresh" ? "animate-spin" : ""}`} />
            Refresh Status
          </button>
          {canCancel && (
            <button
              type="button"
              onClick={handleCancelOrder}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel Before Print
            </button>
          )}
        </div>
      </div>

      {actionMsg && (
        <div className="rounded-2xl border border-[#D6CFC4] bg-[#FAF7F2] px-4 py-3 text-xs font-medium text-[#1C1917]">
          {actionMsg}
        </div>
      )}

      {(order.status === "FULFILLMENT_FAILED" || order.isBulkReview) && order.lastErrorMessage && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          <ShieldAlert className="h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">
              {order.lastErrorCode || "ATTENTION_REQUIRED"}
            </p>
            <p className="mt-0.5">{order.lastErrorMessage}</p>
          </div>
        </div>
      )}

      {/* Production Timeline */}
      {order.status !== "CANCELLED" && (
        <div className="rounded-3xl border border-[#E7E0D6] bg-white p-6 shadow-xs">
          <h2 className="font-serif text-lg font-bold text-[#1C1917] mb-5">
            Production & Courier Fulfillment Timeline
          </h2>
          <div className="grid gap-4 sm:grid-cols-5">
            {TIMELINE_STAGES.map((stage, idx) => {
              const completed = idx <= activeStage;
              return (
                <div
                  key={stage.key}
                  className={`rounded-2xl border p-4 ${
                    completed
                      ? "border-[#C2410C]/40 bg-[#FFF7ED]"
                      : "border-[#EFE9DF] bg-[#FAF7F2] opacity-70"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-[#C2410C]">
                      0{idx + 1}
                    </span>
                    {completed && <CheckCircle2 className="h-4 w-4 text-[#C2410C]" />}
                  </div>
                  <p className="mt-2 font-serif text-sm font-bold text-[#1C1917]">{stage.label}</p>
                  <p className="mt-1 text-[11px] text-[#57534E]">{stage.desc}</p>
                </div>
              );
            })}
          </div>

          {/* AWB Tracking Card */}
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl bg-[#FAF7F2] border border-[#E7E0D6] p-4">
            <div className="flex items-center gap-3">
              <Truck className="h-5 w-5 text-[#C2410C]" />
              <div className="text-xs">
                <p className="font-semibold text-[#1C1917]">
                  Courier: {order.courierName || `Rule (${order.courierRule})`}
                </p>
                <p className="font-mono text-[#57534E]">
                  AWB Number: {order.awbNumber || "Pending dispatch webhook"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {order.trackingUrl && (
                <a
                  href={order.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
                >
                  Track Shipment
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {dryRunEnabled && (
                <>
                  <button
                    type="button"
                    onClick={() => handleSimulateWebhook("shipped")}
                    disabled={busyAction !== null}
                    className="rounded-full border border-[#D6CFC4] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] cursor-pointer"
                  >
                    Simulate Signed Dispatch Webhook
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateWebhook("delivered")}
                    disabled={busyAction !== null}
                    className="rounded-full border border-[#D6CFC4] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] cursor-pointer"
                  >
                    Simulate Delivered Webhook
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Items & Notification Log */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-[#E7E0D6] bg-white p-6 space-y-4">
            <h2 className="font-serif text-lg font-bold text-[#1C1917] flex items-center gap-2">
              <Package className="h-5 w-5 text-[#C2410C]" />
              Personalized Items (₹{order.orderValueInr})
            </h2>
            <div className="space-y-3">
              {order.items.map((item) => {
                const custom = JSON.parse(item.customizationJson) as {
                  customName?: string;
                  quote?: string;
                  giftWrap?: boolean;
                  greetingCardMessage?: string;
                  photoUrl?: string | null;
                  printReadySpec?: string;
                };
                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-4 rounded-2xl border border-[#EFE9DF] bg-[#FAF7F2] p-4 text-xs"
                  >
                    <div className="flex gap-3">
                      {custom.photoUrl && (
                        <Image
                          src={custom.photoUrl}
                          alt={item.productName}
                          width={56}
                          height={56}
                          unoptimized
                          className="h-14 w-14 rounded-lg object-cover border border-[#D6CFC4]"
                        />
                      )}
                      <div>
                        <p className="font-serif text-sm font-bold text-[#1C1917]">
                          {item.productName} × {item.quantity}
                        </p>
                        <p className="font-mono text-[11px] text-[#78716C]">
                          {item.variantLabel} • {item.sku} • {custom.printReadySpec}
                        </p>
                        <p className="mt-1 text-[#44403C]">
                          Custom Text: <strong>{custom.customName || "—"}</strong>{" "}
                          {custom.quote ? `— "${custom.quote}"` : ""}
                        </p>
                        {custom.greetingCardMessage && (
                          <p className="mt-0.5 text-[#57534E]">
                            Greeting Card: &ldquo;{custom.greetingCardMessage}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="font-serif text-sm font-bold text-[#1C1917]">
                      ₹{item.unitPriceInr * item.quantity}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* WhatsApp / Email Automated Updates Log */}
          <div className="rounded-3xl border border-[#E7E0D6] bg-white p-6 space-y-4">
            <h2 className="font-serif text-lg font-bold text-[#1C1917] flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#C2410C]" />
              Automated WhatsApp & Email Updates
            </h2>
            <div className="space-y-2.5">
              {order.notifications.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-[#EFE9DF] bg-[#FAF7F2] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white border border-[#E7E0D6] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#C2410C]">
                      {n.channel}
                    </span>
                    <span className="text-[11px] text-[#78716C]">{n.recipient}</span>
                  </div>
                  <p className="mt-1.5 font-semibold text-[#1C1917]">{n.subject}</p>
                  <p className="mt-0.5 text-[#57534E] whitespace-pre-line">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Damage-Photo Upload Return / Replacement Flow */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleReturnSubmit}
            className="rounded-3xl border border-[#E7E0D6] bg-white p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-[#C2410C]" />
              <h2 className="font-serif text-lg font-bold text-[#1C1917]">
                Damaged Item? Return / Replacement
              </h2>
            </div>
            <p className="text-xs text-[#57534E]">
              Upload clear photos of the damaged product or packaging to initiate an instant QC
              replacement review.
            </p>

            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Issue Reason</label>
              <select
                value={damageReason}
                onChange={(e) => setDamageReason(e.target.value)}
                className="w-full rounded-xl border border-[#D6CFC4] bg-white px-3 py-2 text-xs focus:border-[#C2410C] focus:outline-none"
              >
                <option value="Transit breakage / cracked ceramic">
                  Transit breakage / cracked ceramic
                </option>
                <option value="Print alignment / color defect">
                  Print alignment / color defect
                </option>
                <option value="Wrong variant or engraving typo">
                  Wrong variant or engraving typo
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Notes</label>
              <textarea
                rows={2}
                value={damageNotes}
                onChange={(e) => setDamageNotes(e.target.value)}
                placeholder="Describe the damage observed..."
                className="w-full rounded-xl border border-[#D6CFC4] px-3 py-2 text-xs focus:border-[#C2410C] focus:outline-none"
              />
            </div>

            <div>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBBFA8] bg-[#FAF7F2] px-4 py-4 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C]">
                <Camera className="h-4 w-4 text-[#C2410C]" />
                {uploadingDamage ? "Uploading damage photo..." : "Upload Damage Photo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleDamagePhotoUpload}
                  className="hidden"
                />
              </label>

              {damagePhotos.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {damagePhotos.map((url) => (
                    <Image
                      key={url}
                      src={url}
                      alt="Damage evidence"
                      width={64}
                      height={64}
                      unoptimized
                      className="h-16 w-16 rounded-lg object-cover border border-[#D6CFC4]"
                    />
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={busyAction !== null || damagePhotos.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1C1917] px-5 py-3 text-xs font-semibold text-white hover:bg-[#C2410C] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {busyAction === "return" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Submit Replacement Claim"
              )}
            </button>

            {order.returnRequests.length > 0 && (
              <div className="border-t border-[#F2ECE3] pt-4 space-y-2">
                <p className="text-xs font-semibold text-[#1C1917]">Submitted Claims</p>
                {order.returnRequests.map((req) => {
                  const urls = JSON.parse(req.damagePhotoUrlsJson) as string[];
                  return (
                    <div
                      key={req.id}
                      className="rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] p-3 text-xs"
                    >
                      <div className="flex justify-between font-semibold text-[#1C1917]">
                        <span>{req.reason}</span>
                        <span className="text-[#C2410C]">{req.status}</span>
                      </div>
                      {req.notes && <p className="mt-1 text-[#57534E]">{req.notes}</p>}
                      <div className="mt-2 flex gap-1.5">
                        {urls.map((u) => (
                          <Image
                            key={u}
                            src={u}
                            alt="Claim evidence"
                            width={40}
                            height={40}
                            unoptimized
                            className="h-10 w-10 rounded object-cover border border-[#D6CFC4]"
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
