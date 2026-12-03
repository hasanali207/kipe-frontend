"use client";

import { useLang } from "../Homepages/LanguageProvider";

// Change these lines if your dashboard route prefix is different.
export const TRACKING_EVENT_BASE_PATH = "/dashboard/tracking-events";
export const SCAN_PATH = "/dashboard/scan";

export type TrackingEvent = {
  id: string;
  shipmentId: string;
  status: string;
  location?: string | null;
  notes?: string | null;
  publicNote?: string | null;
  isPublic: boolean;
  eventTime: string;
  createdAt: string;
  shipment?: {
    id: string;
    trackingNumber: string;
    status: string;
    recordStatus: string;
  };
  branch?: { id: string; code: string; name: string } | null;
  createdBy?: { id: string; name: string } | null;
};

export function VisibilityBadge({ isPublic }: { isPublic: boolean }) {
  const { t } = useLang();

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        isPublic ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
      }`}
    >
      {isPublic ? t("Public", "Public") : t("Staff only", "Personnel uniquement")}
    </span>
  );
}

// datetime-local input value -> ISO string
export const toIsoFromLocal = (value: string) => new Date(value).toISOString();
