import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Allows customers who forgot their GC-... order reference to locate orders
 * using their orderRef OR their 10-digit phone + email combination.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    orderRef?: string;
    phone?: string;
    email?: string;
  };

  const orderRef = (body.orderRef || "").trim();
  const phone = (body.phone || "").replace(/\D/g, "").slice(-10);
  const email = (body.email || "").trim().toLowerCase();

  if (orderRef) {
    const order = await prisma.order.findUnique({
      where: { orderRef },
      select: {
        orderRef: true,
        status: true,
        orderValueInr: true,
        courierName: true,
        awbNumber: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ orders: order ? [order] : [] });
  }

  if (!/^\d{10}$/.test(phone) || !email.includes("@")) {
    return NextResponse.json(
      { error: "Enter either an Order Ref (GC-...) OR both 10-digit phone and email." },
      { status: 400 }
    );
  }

  const orders = await prisma.order.findMany({
    where: {
      customerPhone: { contains: phone },
      customerEmail: email,
    },
    select: {
      orderRef: true,
      status: true,
      orderValueInr: true,
      courierName: true,
      awbNumber: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 15,
  });

  return NextResponse.json({ orders });
}
