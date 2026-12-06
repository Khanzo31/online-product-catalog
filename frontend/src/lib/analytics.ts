// frontend/src/lib/analytics.ts

declare global {
  interface Window {
    gtag?: (
      command: "event",
      eventName: string,
      params?: Record<string, string | number | boolean | undefined>,
    ) => void;
  }
}

export function sendGaEvent(
  eventName: string,
  params?: Record<string, string | number | boolean | undefined>,
): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return;
  }

  try {
    window.gtag("event", eventName, params);
  } catch {
    // Analytics must never interrupt user flows
  }
}

export function trackViewItem(item: {
  documentId: string;
  name: string;
  price: number;
  category?: string;
}): void {
  sendGaEvent("view_item", {
    currency: "CAD",
    value: item.price,
    item_id: item.documentId,
    item_name: item.name,
    item_category: item.category || "Collectibles",
  });
}

export function trackGenerateLead(lead: {
  documentId: string;
  name: string;
  price?: number;
  method: "inquiry_form" | "phone" | "sms" | "email";
}): void {
  sendGaEvent("generate_lead", {
    currency: "CAD",
    value: lead.price ?? 0,
    item_id: lead.documentId,
    item_name: lead.name,
    lead_method: lead.method,
  });
}

export function trackWishlistEvent(
  action: "add" | "remove",
  item: { documentId: string; name: string; price: number },
): void {
  sendGaEvent(action === "add" ? "add_to_wishlist" : "remove_from_wishlist", {
    currency: "CAD",
    value: item.price,
    item_id: item.documentId,
    item_name: item.name,
  });
}

export function trackCatalogSearch(searchTerm: string): void {
  const trimmed = searchTerm.trim();
  if (!trimmed) return;
  sendGaEvent("search", { search_term: trimmed });
}