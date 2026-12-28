import "server-only";
import { prisma } from "@/lib/prisma";

async function sendEmailViaResend(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<string> {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const from = (process.env.EMAIL_FROM || "Vibears Gifts <orders@vibears.in>").trim();
  if (!apiKey) return "DISPATCHED (DRY_RUN)";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        text: params.text,
      }),
    });
    return res.ok ? "SENT_LIVE (RESEND)" : `FAILED_HTTP_${res.status}`;
  } catch {
    return "FAILED_NETWORK";
  }
}

async function sendWhatsAppViaWebhook(params: {
  phone: string;
  message: string;
  orderRef: string;
}): Promise<string> {
  const apiUrl = (process.env.WHATSAPP_API_URL || "").trim();
  const apiToken = (process.env.WHATSAPP_API_TOKEN || "").trim();
  if (!apiUrl || !apiToken) return "DISPATCHED (DRY_RUN)";

  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: params.phone,
        type: "text",
        text: { body: params.message },
        order_ref: params.orderRef,
      }),
    });
    return res.ok ? "SENT_LIVE (WHATSAPP)" : `FAILED_HTTP_${res.status}`;
  } catch {
    return "FAILED_NETWORK";
  }
}

/**
 * Dispatches automated customer notifications via WhatsApp & Email transports
 * (when configured) and persists an auditable NotificationLog trail.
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

  const waText = `Hi ${customerName}, ${message}`;
  const emailSubject = `[Vibears Gifts] ${orderRef} — ${eventLabel}`;
  const emailBody = `Hello ${customerName},\n\n${message}\n\nTrack your gift live anytime at https://gifts.vibears.in/orders/${orderRef}`;

  const [waStatus, emailStatus] = await Promise.all([
    sendWhatsAppViaWebhook({ phone: customerPhone, message: waText, orderRef }),
    sendEmailViaResend({ to: customerEmail, subject: emailSubject, text: emailBody }),
  ]);

  await prisma.notificationLog.createMany({
    data: [
      {
        orderId,
        channel: "whatsapp",
        recipient: customerPhone,
        subject: `Order ${orderRef}: ${eventLabel}`,
        message: waText,
        status: waStatus,
      },
      {
        orderId,
        channel: "email",
        recipient: customerEmail,
        subject: emailSubject,
        message: emailBody,
        status: emailStatus,
      },
    ],
  });
}
