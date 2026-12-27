import "server-only";
import { prisma } from "@/lib/prisma";

/**
 * Records automated customer notifications for WhatsApp and Email channels.
 * In production, plug Resend/SES and WhatsApp Cloud API / Gupshup transports here.
 */
export async function dispatchCustomerNotifications(params: {
  orderId: string;
  orderRef: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  eventLabel: string;
  message: string;
}) {
  const { orderId, orderRef, customerName, customerPhone, customerEmail, eventLabel, message } =
    params;

  const entries = [
    {
      orderId,
      channel: "whatsapp",
      recipient: customerPhone,
      subject: `Order ${orderRef}: ${eventLabel}`,
      message: `Hi ${customerName}, ${message}`,
      status: "DISPATCHED",
    },
    {
      orderId,
      channel: "email",
      recipient: customerEmail,
      subject: `[Vibears Gifts] ${orderRef} — ${eventLabel}`,
      message: `Hello ${customerName},\n\n${message}\n\nTrack your gift live anytime on your order page.`,
      status: "DISPATCHED",
    },
  ];

  await prisma.notificationLog.createMany({ data: entries });
}
