"use client";

import { useLang } from "../Homepages/LanguageProvider";

// Change this one line if your dashboard route prefix is different.
export const TRANSFER_BASE_PATH = "/dashboard/transfers";

export const TRANSFER_STATUS_OPTIONS = ["DISPATCHED", "RECEIVED", "CANCELLED"] as const;

type BranchRef = { id: string; code: string; name: string; city?: string | null };

export type Transfer = {
  id: string;
  shipmentId: string;
  fromBranchId: string;
  toBranchId: string;
  status: string;
  reference?: string | null;
  notes?: string | null;
  dispatchedAt: string;
  receivedAt?: string | null;
  createdAt: string;
  shipment?: {
    id: string;
    trackingNumber: string;
    status: string;
    recordStatus: string;
    packageCount: number;
    totalWeight: string | number;
    originCity: string;
    destinationCity: string;
    destinationBranchId?: string | null;
    currentBranchId?: string | null;
  };
  fromBranch?: BranchRef;
  toBranch?: BranchRef;
  dispatchedBy?: { id: string; name: string } | null;
  receivedBy?: { id: string; name: string } | null;
};

const STATUS_STYLES: Record<string, string> = {
  DISPATCHED: "bg-amber-50 text-amber-700",
  RECEIVED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-slate-200 text-slate-600",
};

export function TransferStatusBadge({ value }: { value: string }) {
  const { t } = useLang();

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        STATUS_STYLES[value] || "bg-slate-100 text-slate-600"
      }`}
    >
      {value === "DISPATCHED" ? t("ON THE WAY", "EN ROUTE") : value}
    </span>
  );
}
