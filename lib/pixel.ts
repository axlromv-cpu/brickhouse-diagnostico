declare global {
  interface Window {
    fbq?: (
      command: string,
      eventName: string,
      params?: Record<string, string | number | boolean>
    ) => void;
  }
}

export function trackLead(params?: {
  content_name?: string;
  currency?: string;
  value?: number;
}): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.fbq === "function") {
      window.fbq("track", "Lead", {
        content_name: params?.content_name ?? "Diagnostico Patrimonial Brickhouse",
        currency: params?.currency ?? "MXN",
        ...(typeof params?.value === "number" ? { value: params.value } : {}),
      });
    }
  } catch {
    // No-op if Meta Pixel is blocked or unavailable
  }
}

export function trackContact(params?: {
  content_name?: string;
  content_category?: string;
  value?: number;
}): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.fbq === "function") {
      window.fbq("track", "Contact", {
        content_name: params?.content_name ?? "WhatsApp Cita Brickhouse",
        content_category: params?.content_category ?? "Real Estate",
        currency: "MXN",
        ...(typeof params?.value === "number" ? { value: params.value } : {}),
      });
    }
  } catch {
    // No-op if Meta Pixel is blocked or unavailable
  }
}
