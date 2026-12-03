"use client";

// Change this one line if your dashboard route prefix is different.
export const SHIPMENT_BASE_PATH = "/dashboard/shipments";

export const SHIPMENT_STATUS_OPTIONS = [
  "BOOKED",
  "RECEIVED",
  "PROCESSING",
  "DISPATCHED",
  "IN_TRANSIT",
  "ARRIVED_AT_DESTINATION",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "ON_HOLD",
  "DELAYED",
  "FAILED_DELIVERY",
  "DAMAGED",
  "LOST",
  "RETURNED",
  "CANCELLED",
] as const;

// BOOKED and CANCELLED have their own actions (Book / Cancel)
export const UPDATABLE_STATUS_OPTIONS = SHIPMENT_STATUS_OPTIONS.filter(
  (status) => status !== "BOOKED" && status !== "CANCELLED",
);

export const RECORD_STATUS_OPTIONS = ["DRAFT", "BOOKED", "CONFIRMED", "CANCELLED"] as const;

export const CARGO_MODES = ["AIR", "SEA", "ROAD", "MULTIMODAL"] as const;

export const TERMINAL_STATUSES = ["DELIVERED", "CANCELLED", "RETURNED", "LOST"];

type Money = string | number;

export type Party = {
  id: string;
  customerNumber?: string;
  name: string;
  companyName?: string | null;
  phone: string;
  email?: string | null;
  city?: string | null;
  country?: string | null;
  address?: string | null;
};

type BranchRef = { id: string; code: string; name: string; city?: string | null };

export type ShipmentPackage = {
  id: string;
  packageNumber: string;
  packageType?: string | null;
  quantity: number;
  weight: Money;
  length?: Money | null;
  width?: Money | null;
  height?: Money | null;
  contentsDescription?: string | null;
  status: string;
};

export type ShipmentEventItem = {
  id: string;
  status: string;
  location?: string | null;
  notes?: string | null;
  publicNote?: string | null;
  isPublic: boolean;
  eventTime: string;
  branch?: { id: string; code: string; name: string } | null;
  createdBy?: { id: string; name: string } | null;
};

export type Shipment = {
  id: string;
  trackingNumber: string;
  manualReference?: string | null;
  recordStatus: string;
  status: string;
  senderId: string;
  receiverId: string;
  sender?: Party;
  receiver?: Party;
  originBranchId?: string | null;
  destinationBranchId?: string | null;
  originBranch?: BranchRef | null;
  destinationBranch?: BranchRef | null;
  currentBranch?: BranchRef | null;
  originCountry?: string | null;
  originCity: string;
  destinationCountry?: string | null;
  destinationCity: string;
  pickupAddress?: string | null;
  deliveryAddress: string;
  serviceTypeId: string;
  serviceType?: { id: string; code: string; name: string; cargoMode?: string };
  cargoMode: string;
  bookingDate: string;
  expectedDeliveryDate?: string | null;
  deliveredAt?: string | null;
  cargoDescription: string;
  packageCount: number;
  totalWeight: Money;
  length?: Money | null;
  width?: Money | null;
  height?: Money | null;
  declaredValue?: Money | null;
  currency: string;
  handlingInstructions?: string | null;
  internalNotes?: string | null;
  cancellationReason?: string | null;
  createdAt: string;
  createdBy?: { id: string; name: string };
  packages?: ShipmentPackage[];
  events?: ShipmentEventItem[];
  charges?: { id: string; type: string; description?: string | null; amount: Money }[];
  invoices?: {
    id: string;
    invoiceNumber: string;
    status: string;
    total: Money;
    paidAmount: Money;
  }[];
  deliveries?: {
    id: string;
    deliveryNumber: string;
    status: string;
    plannedDate?: string | null;
    completedAt?: string | null;
  }[];
  _count?: { packages: number; events?: number };
};

// ---------- helpers ----------

export const formatDateTime = (date?: string | null) => {
  if (!date) return "—";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

export const weightText = (value?: Money | null) =>
  `${Number(value ?? 0).toLocaleString(undefined, { maximumFractionDigits: 3 })} kg`;

export const moneyText = (value?: Money | null, currency = "") =>
  `${currency ? `${currency} ` : ""}${Number(value ?? 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const dateInputValue = (iso?: string | null) => (iso ? iso.slice(0, 10) : "");

export const isOverdue = (s: Shipment) =>
  Boolean(s.expectedDeliveryDate) &&
  new Date(s.expectedDeliveryDate as string).getTime() < Date.now() &&
  !TERMINAL_STATUSES.includes(s.status) &&
  s.recordStatus !== "DRAFT";

// ---------- badges ----------

const STATUS_STYLES: Record<string, string> = {
  BOOKED: "bg-slate-100 text-slate-700",
  RECEIVED: "bg-blue-50 text-blue-700",
  PROCESSING: "bg-indigo-50 text-indigo-700",
  DISPATCHED: "bg-violet-50 text-violet-700",
  IN_TRANSIT: "bg-sky-50 text-sky-700",
  ARRIVED_AT_DESTINATION: "bg-teal-50 text-teal-700",
  OUT_FOR_DELIVERY: "bg-amber-50 text-amber-700",
  DELIVERED: "bg-emerald-50 text-emerald-700",
  ON_HOLD: "bg-orange-50 text-orange-700",
  DELAYED: "bg-yellow-50 text-yellow-700",
  FAILED_DELIVERY: "bg-red-50 text-red-700",
  DAMAGED: "bg-red-50 text-red-700",
  LOST: "bg-red-100 text-red-800",
  RETURNED: "bg-slate-100 text-slate-600",
  CANCELLED: "bg-slate-200 text-slate-600",
};

export function ShipmentStatusBadge({ value }: { value: string }) {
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

const RECORD_STYLES: Record<string, string> = {
  DRAFT: "bg-amber-50 text-amber-700",
  BOOKED: "bg-blue-50 text-blue-700",
  CONFIRMED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-slate-200 text-slate-600",
};

export function RecordStatusBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        RECORD_STYLES[value] || "bg-slate-100 text-slate-600"
      }`}
    >
      {value}
    </span>
  );
}
