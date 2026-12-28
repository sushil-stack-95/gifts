import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { PrintButton } from "@/components/PrintButton";

async function SlipContent({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin");
  }

  const { id } = await params;
  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderRef: id }] },
    include: { items: true },
  });

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-sm text-[#78716C]">Order not found.</p>
        <Link href="/admin" className="mt-4 inline-block text-xs font-semibold text-[#C2410C]">
          ← Back to Admin
        </Link>
      </div>
    );
  }

  const addr = JSON.parse(order.shippingAddressJson) as {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 space-y-6 bg-white my-6 border border-[#E7E0D6] rounded-2xl print:border-0 print:my-0">
      <div className="flex items-center justify-between border-b border-[#E7E0D6] pb-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase text-[#C2410C]">
            Vibears Gifts • Production Job Card
          </p>
          <h1 className="font-serif text-2xl font-bold text-[#1C1917]">{order.orderRef}</h1>
          <p className="text-xs text-[#57534E]">
            MF ID: {order.mfOrderId || "Pending"} • {order.paymentMethod.toUpperCase()} • ₹
            {order.orderValueInr}
          </p>
        </div>
        <div className="flex items-center gap-3 print:hidden">
          <Link href="/admin" className="text-xs font-semibold text-[#57534E] hover:text-[#1C1917]">
            ← Admin
          </Link>
          <PrintButton />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 text-xs border-b border-[#E7E0D6] pb-4">
        <div>
          <p className="font-semibold uppercase text-[#78716C]">Ship To</p>
          <p className="mt-1 font-bold text-[#1C1917]">{order.customerName}</p>
          <p>{addr.line1}</p>
          {addr.line2 && <p>{addr.line2}</p>}
          <p>
            {addr.city}, {addr.state} — {addr.pincode}
          </p>
          <p>
            {order.customerPhone} • {order.customerEmail}
          </p>
        </div>
        <div>
          <p className="font-semibold uppercase text-[#78716C]">Fulfillment &amp; Courier</p>
          <p className="mt-1">Courier: {order.courierName || order.courierRule}</p>
          <p>AWB: {order.awbNumber || "Pending dispatch"}</p>
          <p>Status: {order.status}</p>
        </div>
      </div>

      <div className="space-y-4">
        {order.items.map((item) => {
          const custom = JSON.parse(item.customizationJson) as {
            customName?: string;
            quote?: string;
            fontFamily?: string;
            textColor?: string;
            photoUrl?: string | null;
            printReadySpec?: string;
            printReadyExportUrl?: string | null;
            giftWrap?: boolean;
            greetingCardMessage?: string;
          };
          return (
            <div
              key={item.id}
              className="rounded-xl border border-[#E7E0D6] p-4 space-y-3 text-xs"
            >
              <div className="flex justify-between font-bold text-[#1C1917]">
                <span>
                  {item.productName} ({item.variantLabel}) × {item.quantity}
                </span>
                <span className="font-mono">{item.sku}</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 text-[#44403C]">
                <p>
                  <strong>Print Spec:</strong> {custom.printReadySpec}
                </p>
                <p>
                  <strong>Gift Wrap:</strong> {custom.giftWrap ? "Yes (Branded Wrap)" : "Standard Box"}
                </p>
                <p>
                  <strong>Custom Name:</strong> {custom.customName || "—"}
                </p>
                <p>
                  <strong>Quote:</strong> {custom.quote || "—"}
                </p>
              </div>
              {custom.greetingCardMessage && (
                <div className="rounded-lg bg-[#FAF7F2] border border-[#E7E0D6] p-3">
                  <p className="font-semibold uppercase text-[10px] text-[#9A3412]">
                    Greeting Card Print Text
                  </p>
                  <p className="mt-1 font-serif text-sm italic text-[#1C1917]">
                    &ldquo;{custom.greetingCardMessage}&rdquo;
                  </p>
                </div>
              )}
              <div className="flex flex-wrap gap-3 print:hidden">
                {custom.printReadyExportUrl && (
                  <a
                    href={custom.printReadyExportUrl}
                    download
                    className="rounded-full bg-[#C2410C] px-3.5 py-1.5 font-semibold text-white"
                  >
                    Download 300 DPI Composite PNG
                  </a>
                )}
                {custom.photoUrl && (
                  <a
                    href={custom.photoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-[#D6CFC4] px-3.5 py-1.5 font-semibold text-[#1C1917]"
                  >
                    Open Original Customer Photo
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminOrderSlipPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={<div className="p-12 text-center text-sm text-[#78716C]">Loading job slip...</div>}
    >
      <SlipContent params={params} />
    </Suspense>
  );
}
