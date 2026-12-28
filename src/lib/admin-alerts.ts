import "server-only";
import { prisma } from "@/lib/prisma";

/**
 * Records critical operational alerts (e.g. 402 INSUFFICIENT_BALANCE) in DB
 * and dispatches optional Telegram Bot alert when configured.
 */
export async function raiseAdminAlert(params: {
  severity?: "CRITICAL" | "WARNING" | "INFO";
  code: string;
  title: string;
  message: string;
  orderRef?: string;
}) {
  const alert = await prisma.adminAlert.create({
    data: {
      severity: params.severity || "CRITICAL",
      code: params.code,
      title: params.title,
      message: params.message,
      orderRef: params.orderRef || null,
    },
  });

  const botToken = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || "").trim();
  if (botToken && chatId) {
    try {
      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: `[Vibears Gifts ${alert.severity}] ${alert.code}\n${alert.title}\n${alert.message}${
            alert.orderRef ? `\nOrder: ${alert.orderRef}` : ""
          }`,
        }),
      });
    } catch {
      // Never block order flow if Telegram alert fails
    }
  }

  return alert;
}
