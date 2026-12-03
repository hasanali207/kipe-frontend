"use client";

// Change this one line if your dashboard route prefix is different.
export const DELIVERY_BASE_PATH = "/dashboard/deliveries";

export const DELIVERY_STATUS_OPTIONS = [
  "ASSIGNED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "FAILED",
  "CANCELLED",
] as const;

type Money = string | number;

export type DeliveryAttempt = {
  id: string;
  attemptNumber: number;
  status: string;
  failureReason?: string | null;
  recipientName?: string | null;
  signatureUrl?: string | null;
  photoUrl?: string | null;
  latitude?: Money | null;
  longitude?: Money | null;
  notes?: string | null;
  attemptedAt: string;
  attemptedBy?: { id: string; name: string } | null;
};

export type Delivery = {
  id: string;
  deliveryNumber: string;
  shipmentId: string;
  assignedToId?: string | null;
  assignedTo?: { id: string; name: string; phone?: string | null } | null;
  partnerName?: string | null;
  vehicle?: string | null;
  status: string;
  plannedDate?: string | null;
  completedAt?: string | null;
  recipientName?: string | null;
  signatureUrl?: string | null;
  photoUrl?: string | null;
  latitude?: Money | null;
  longitude?: Money | null;
  notes?: string | null;
  createdAt: string;
  shipment?: {
    id: string;
    trackingNumber: string;
    status: string;
    recordStatus: string;
    currentBranchId?: string | null;
    destinationCity: string;
    deliveryAddress: string;
    packageCount: number;
    totalWeight: Money;
    receiver?: { id: string; name: string; phone: string };
  };
  attempts?: DeliveryAttempt[];
  _count?: { attempts: number };
};

export type Driver = { id: string; name: string; phone?: string | null };

export type Summary = { total: number; byStatus: Record<string, number> };

export const emptySummary: Summary = {
  total: 0,
  byStatus: { ASSIGNED: 0, OUT_FOR_DELIVERY: 0, DELIVERED: 0, FAILED: 0, CANCELLED: 0 },
};

const STATUS_STYLES: Record<string, string> = {
  ASSIGNED: "bg-violet-50 text-violet-700",
  OUT_FOR_DELIVERY: "bg-amber-50 text-amber-700",
  DELIVERED: "bg-emerald-50 text-emerald-700",
  FAILED: "bg-red-50 text-red-700",
  CANCELLED: "bg-slate-200 text-slate-600",
};

export function DeliveryStatusBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        STATUS_STYLES[value] || "bg-slate-100 text-slate-600"
      }`}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}

export const responsibleText = (d: Pick<Delivery, "assignedTo" | "partnerName">) =>
  d.assignedTo?.name || d.partnerName || "Unassigned";
