declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackEvent(eventName: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, params);
    }
    if (typeof window.fbq === "function") {
      const fbEventMap: Record<string, string> = {
        add_to_cart: "AddToCart",
        begin_checkout: "InitiateCheckout",
        purchase: "Purchase",
        deal_click: "Lead",
        generate_lead: "Lead",
        share_gift: "ViewContent",
      };
      window.fbq("track", fbEventMap[eventName] || "CustomEvent", params);
    }
  } catch {
    // Ignore analytics blocked by browser privacy extensions
  }
}
