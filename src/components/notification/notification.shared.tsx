"use client";

// Change these lines if your dashboard route prefix is different.
export const TEMPLATE_BASE_PATH = "/dashboard/notification-templates";
export const NOTIFICATION_BASE_PATH = "/dashboard/notifications";

export const EVENT_OPTIONS = [
  "BOOKED",
  "DISPATCHED",
  "ARRIVED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "EXCEPTION",
] as const;

export const CHANNEL_OPTIONS = ["EMAIL", "SMS", "WHATSAPP"] as const;

export const NOTIFICATION_STATUS_OPTIONS = ["SENT", "FAILED", "PENDING"] as const;

// Longest message per channel (same limits as the server)
export const MAX_BODY_LENGTH: Record<string, number> = { EMAIL: 5000, SMS: 600, WHATSAPP: 1500 };

export type Template = {
  id: string;
  event: string;
  channel: string;
  subject?: string | null;
  body: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Placeholder = { name: string; token: string; example: string };

export type NotificationLog = {
  id: string;
  shipmentId?: string | null;
  customerId?: string | null;
  event: string;
  channel: string;
  recipient: string;
  subject?: string | null;
  body: string;
  status: string;
  providerRef?: string | null;
  error?: string | null;
  sentAt?: string | null;
  createdAt: string;
  shipment?: { id: string; trackingNumber: string; status: string } | null;
  customer?: { id: string; customerNumber: string; name: string } | null;
};

export const eventLabel = (value: string) => value.replaceAll("_", " ");

const STATUS_STYLES: Record<string, string> = {
  SENT: "bg-emerald-50 text-emerald-700",
  FAILED: "bg-red-50 text-red-700",
  PENDING: "bg-amber-50 text-amber-700",
};

export function NotificationStatusBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        STATUS_STYLES[value] || "bg-slate-100 text-slate-600"
      }`}
    >
      {value}
    </span>
  );
}

export function ChannelBadge({ value }: { value: string }) {
  const styles: Record<string, string> = {
    EMAIL: "bg-sky-50 text-sky-700",
    SMS: "bg-violet-50 text-violet-700",
    WHATSAPP: "bg-emerald-50 text-emerald-700",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[value] || "bg-slate-100 text-slate-600"
      }`}
    >
      {value}
    </span>
  );
}

// Same replacement as the server, used for the live preview in the editor
export const renderPreview = (text: string, placeholders: Placeholder[]) =>
  text.replace(/{{\s*([A-Za-z0-9_]+)\s*}}/g, (match, key: string) => {
    const found = placeholders.find((item) => item.name === key);
    return found ? found.example : match;
  });
