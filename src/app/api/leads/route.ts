import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseLeadContact } from "@/lib/leads";

export async function POST(request: NextRequest) {
  let body: { contact?: string; interest?: string; sourcePage?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = parseLeadContact(body.contact);
  if (!parsed) {
    return NextResponse.json(
      { error: "Enter a valid 10-digit WhatsApp number or email address" },
      { status: 400 }
    );
  }

  const interest = (body.interest || "DAILY_DEALS").trim().slice(0, 40) || "DAILY_DEALS";
  const sourcePage = (body.sourcePage || "/").trim().slice(0, 120) || "/";

  const lead = await prisma.subscriberLead.upsert({
    where: { contact: parsed.contact },
    update: { interest, sourcePage },
    create: {
      contact: parsed.contact,
      channel: parsed.channel,
      interest,
      sourcePage,
    },
  });

  return NextResponse.json(
    {
      ok: true,
      channel: lead.channel,
      message:
        lead.channel === "WHATSAPP"
          ? "Subscribed! You will receive top gift deals & festive alerts on WhatsApp."
          : "Subscribed! Deal alerts & occasion reminders activated.",
    },
    { status: 201 }
  );
}
