export function parseLeadContact(raw: string | null | undefined): {
  contact: string;
  channel: "WHATSAPP" | "EMAIL";
} | null {
  const value = (raw || "").trim();
  if (!value) return null;

  if (value.includes("@")) {
    const email = value.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
    return { contact: email, channel: "EMAIL" };
  }

  const digits = value.replace(/\D/g, "");
  const normalizedPhone = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  if (!/^[6-9]\d{9}$/.test(normalizedPhone)) return null;
  return { contact: normalizedPhone, channel: "WHATSAPP" };
}
