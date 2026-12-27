import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { isMerchFactoryDryRun } from "@/lib/merchfactory/client";
import { OrderTrackerClient, OrderViewData } from "@/components/OrderTrackerClient";

export const metadata: Metadata = {
  title: "Order Tracking | Vibears Gifts",
  robots: { index: false, follow: false },
};

async function OrderLoader({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;

  const order = await prisma.order.findFirst({
    where: { OR: [{ orderRef: ref }, { id: ref }] },
    include: {
      items: true,
      notifications: { orderBy: { createdAt: "desc" } },
      returnRequests: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold text-[#1C1917]">Order Not Found</h1>
        <p className="text-sm text-[#57534E]">
          We couldn&apos;t find an order matching reference <code className="font-mono">{ref}</code>.
        </p>
        <Link
          href="/"
          className="inline-block rounded-full bg-[#C2410C] px-6 py-2.5 text-xs font-semibold text-white"
        >
          Back to Storefront
        </Link>
      </div>
    );
  }

  const serialized: OrderViewData = {
    ...order,
    createdAt: order.createdAt.toISOString(),
    notifications: order.notifications.map((n) => ({
      ...n,
      createdAt: n.createdAt.toISOString(),
    })),
    returnRequests: order.returnRequests.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  };

  return (
    <OrderTrackerClient
      initialOrder={serialized}
      dryRunEnabled={isMerchFactoryDryRun()}
    />
  );
}

export default function OrderPage({ params }: { params: Promise<{ ref: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-20 text-center text-sm text-[#78716C]">
          Loading order tracking & fulfillment status...
        </div>
      }
    >
      <OrderLoader params={params} />
    </Suspense>
  );
}
