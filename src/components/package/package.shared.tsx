"use client";

// Change this one line if your dashboard route prefix is different.
export const PACKAGE_BASE_PATH = "/dashboard/packages";

export const PACKAGE_STATUS_OPTIONS = ["NORMAL", "DAMAGED", "MISSING", "REPACKED"] as const;

// Packages can be added, changed or removed only before the shipment is dispatched
const EDITABLE_SHIPMENT_STATUSES = ["BOOKED", "RECEIVED", "PROCESSING"];

type Money = string | number;

export type ShipmentRef = {
  id: string;
  trackingNumber: string;
  status: string;
  recordStatus: string;
  currentBranchId?: string | null;
  currentBranch?: { id: string; code: string; name: string } | null;
  originCity?: string;
  destinationCity?: string;
  sender?: { name: string };
  receiver?: { name: string };
};

export type PackageItem = {
  id: string;
  shipmentId: string;
  packageNumber: string;
  packageType?: string | null;
  quantity: number;
  weight: Money;
  length?: Money | null;
  width?: Money | null;
  height?: Money | null;
  contentsDescription?: string | null;
  status: string;
  locationId?: string | null;
  createdAt: string;
  shipment?: ShipmentRef;
  location?: {
    id: string;
    code: string;
    description?: string | null;
    branch?: { id: string; code: string; name: string };
  } | null;
  exceptions?: {
    id: string;
    type: string;
    description?: string | null;
    createdAt: string;
    reportedBy?: { id: string; name: string };
  }[];
};

export const canEditPackages = (shipment?: { status: string; recordStatus: string }) =>
  Boolean(shipment) &&
  shipment?.recordStatus !== "CANCELLED" &&
  EDITABLE_SHIPMENT_STATUSES.includes(shipment?.status as string);

export const canMovePackages = (shipment?: { status: string; recordStatus: string }) =>
  Boolean(shipment) &&
  shipment?.recordStatus !== "CANCELLED" &&
  !["DELIVERED", "CANCELLED", "RETURNED", "LOST"].includes(shipment?.status as string);

export const sizeText = (p: Pick<PackageItem, "length" | "width" | "height">) =>
  p.length || p.width || p.height
    ? `${p.length ?? "-"} x ${p.width ?? "-"} x ${p.height ?? "-"}`
    : "—";

const STATUS_STYLES: Record<string, string> = {
  NORMAL: "bg-emerald-50 text-emerald-700",
  DAMAGED: "bg-red-50 text-red-700",
  MISSING: "bg-orange-50 text-orange-700",
  REPACKED: "bg-sky-50 text-sky-700",
};

export function PackageStatusBadge({ value }: { value: string }) {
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
