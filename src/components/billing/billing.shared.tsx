"use client";

// Change these lines if your dashboard route prefix is different.
export const CHARGE_BASE_PATH = "/dashboard/charges";
export const INVOICE_BASE_PATH = "/dashboard/invoices";
export const PAYMENT_BASE_PATH = "/dashboard/payments";

export const CHARGE_TYPES = ["FREIGHT", "HANDLING", "PACKAGING", "INSURANCE", "OTHER"] as const;

export const INVOICE_STATUS_OPTIONS = [
  "DRAFT",
  "ISSUED",
  "PARTIALLY_PAID",
  "PAID",
  "CANCELLED",
] as const;

export const PAYMENT_METHODS = [
  "CASH",
  "BANK_TRANSFER",
  "MOBILE_MONEY",
  "CARD",
  "CHEQUE",
  "ONLINE_GATEWAY",
] as const;

export const PAYMENT_STATUS_OPTIONS = ["COMPLETED", "REVERSED"] as const;

// Decimal columns arrive from the API as strings
type Money = string | number;

export type Charge = {
  id: string;
  shipmentId: string;
  type: string;
  description?: string | null;
  amount: Money;
  createdAt: string;
  shipment?: {
    id: string;
    trackingNumber: string;
    status: string;
    recordStatus: string;
    currency: string;
  };
};

export type InvoiceItem = {
  id?: string;
  type: string;
  description: string;
  quantity: number;
  unitPrice: Money;
  amount?: Money;
};

export type Payment = {
  id: string;
  paymentNumber: string;
  invoiceId: string;
  shipmentId: string;
  type: string;
  method: string;
  status: string;
  amount: Money;
  paymentDate: string;
  reference?: string | null;
  notes?: string | null;
  createdAt: string;
  invoice?: {
    id: string;
    invoiceNumber: string;
    status: string;
    total: Money;
    paidAmount: Money;
    currency: string;
    customer?: { id: string; name: string };
  };
  shipment?: { id: string; trackingNumber: string };
  receivedBy?: { id: string; name: string };
};

export type Invoice = {
  id: string;
  invoiceNumber: string;
  shipmentId: string;
  customerId: string;
  status: string;
  currency: string;
  subtotal: Money;
  discount: Money;
  tax: Money;
  total: Money;
  paidAmount: Money;
  balance: Money;
  issueDate: string;
  dueDate?: string | null;
  notes?: string | null;
  createdAt: string;
  shipment?: {
    id: string;
    trackingNumber: string;
    status: string;
    recordStatus: string;
    currency: string;
  };
  customer?: {
    id: string;
    customerNumber: string;
    name: string;
    phone: string;
    email?: string | null;
    address?: string | null;
  };
  createdBy?: { id: string; name: string };
  items?: InvoiceItem[];
  payments?: Payment[];
};

export const methodLabel = (value: string) => value.replaceAll("_", " ");

export const isInvoiceOverdue = (invoice: Pick<Invoice, "status" | "dueDate">) =>
  Boolean(invoice.dueDate) &&
  new Date(invoice.dueDate as string).getTime() < Date.now() &&
  (invoice.status === "ISSUED" || invoice.status === "PARTIALLY_PAID");

const INVOICE_STYLES: Record<string, string> = {
  DRAFT: "bg-amber-50 text-amber-700",
  ISSUED: "bg-blue-50 text-blue-700",
  PARTIALLY_PAID: "bg-violet-50 text-violet-700",
  PAID: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-slate-200 text-slate-600",
};

export function InvoiceStatusBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        INVOICE_STYLES[value] || "bg-slate-100 text-slate-600"
      }`}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}

export function PaymentStatusBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        value === "COMPLETED" ? "bg-emerald-50 text-emerald-700" : "bg-slate-200 text-slate-600"
      }`}
    >
      {value}
    </span>
  );
}

export function ChargeTypeBadge({ value }: { value: string }) {
  const styles: Record<string, string> = {
    FREIGHT: "bg-sky-50 text-sky-700",
    HANDLING: "bg-indigo-50 text-indigo-700",
    PACKAGING: "bg-amber-50 text-amber-700",
    INSURANCE: "bg-teal-50 text-teal-700",
    OTHER: "bg-slate-100 text-slate-600",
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
