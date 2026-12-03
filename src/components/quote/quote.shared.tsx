"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";

export const QUOTE_API = "/api/v1/quote-requests";
export const QUOTES_PATH = "/dashboard/quotes";

export type QuoteStatus =
  "NEW" | "CONTACTED" | "QUOTED" | "WON" | "LOST" | "SPAM";
export type QuoteService =
  "AIR" | "SEA" | "ROAD" | "CUSTOMS" | "LOGISTICS" | "PURCHASE" | "OTHER";

export type QuoteRequest = {
  id: string;
  quoteNumber: string;
  status: QuoteStatus;
  service: QuoteService;
  name: string;
  companyName?: string | null;
  email?: string | null;
  phone: string;
  origin?: string | null;
  destination?: string | null;
  weightKg?: string | number | null;
  volumeM3?: string | number | null;
  packageCount?: number | null;
  goodsDescription?: string | null;
  details?: string | null;
  preferredDate?: string | null;
  locale?: string | null;
  source?: string | null;
  quotedAmount?: string | number | null;
  currency?: string | null;
  internalNotes?: string | null;
  lostReason?: string | null;
  contactedAt?: string | null;
  closedAt?: string | null;
  assignedToId?: string | null;
  assignedTo?: { id: string; name: string; email: string } | null;
  customerId?: string | null;
  customer?: { id: string; customerNumber: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
  matchingCustomers?: {
    id: string;
    customerNumber: string;
    name: string;
    companyName?: string | null;
    email?: string | null;
    phone: string;
    city?: string | null;
    isActive: boolean;
  }[];
};

export type QuoteStats = {
  total: number;
  open: number;
  newCount: number;
  unassigned: number;
  newThisWeek: number;
  last30Days: number;
  wonLast30Days: number;
  conversionRate: number;
  byStatus: Record<string, number>;
  byService: Record<string, number>;
};

export const QUOTE_STATUSES: QuoteStatus[] = [
  "NEW",
  "CONTACTED",
  "QUOTED",
  "WON",
  "LOST",
  "SPAM",
];
export const QUOTE_SERVICES: QuoteService[] = [
  "AIR",
  "SEA",
  "ROAD",
  "CUSTOMS",
  "LOGISTICS",
  "PURCHASE",
  "OTHER",
];

export const STATUS_LABEL: Record<QuoteStatus, [en: string, fr: string]> = {
  NEW: ["New", "Nouvelle"],
  CONTACTED: ["Contacted", "Contacté"],
  QUOTED: ["Quote sent", "Devis envoyé"],
  WON: ["Won", "Gagnée"],
  LOST: ["Lost", "Perdue"],
  SPAM: ["Spam", "Spam"],
};

export const STATUS_STYLE: Record<QuoteStatus, { badge: string; dot: string }> =
  {
    NEW: { badge: "border-sky-200 bg-sky-50 text-sky-700", dot: "bg-sky-500" },
    CONTACTED: {
      badge: "border-indigo-200 bg-indigo-50 text-indigo-700",
      dot: "bg-indigo-500",
    },
    QUOTED: {
      badge: "border-amber-200 bg-amber-50 text-amber-700",
      dot: "bg-amber-500",
    },
    WON: {
      badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
      dot: "bg-emerald-500",
    },
    LOST: {
      badge: "border-rose-200 bg-rose-50 text-rose-700",
      dot: "bg-rose-500",
    },
    SPAM: {
      badge: "border-slate-200 bg-slate-100 text-slate-500",
      dot: "bg-slate-400",
    },
  };

export const SERVICE_LABEL: Record<QuoteService, [en: string, fr: string]> = {
  AIR: ["Air Cargo", "Air Cargo"],
  SEA: ["Sea Groupage", "Groupage Maritime"],
  ROAD: ["Road Transport", "Transport Routier"],
  CUSTOMS: ["Transit & Customs", "Transit – Douane"],
  LOGISTICS: ["Logistics", "Logistique"],
  PURCHASE: ["Purchasing Center", "Centrale d'Achat"],
  OTHER: ["Other", "Autre"],
};

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  const { t } = useLang();
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.NEW;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-bold ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {t(...(STATUS_LABEL[status] ?? STATUS_LABEL.NEW))}
    </span>
  );
}

export const numberText = (value?: string | number | null, digits = 2) => {
  if (value === null || value === undefined || value === "") return "—";
  const parsed = Number(value);
  return Number.isFinite(parsed)
    ? parsed.toLocaleString("fr-FR", { maximumFractionDigits: digits })
    : "—";
};

export const moneyText = (
  value?: string | number | null,
  currency?: string | null,
) => {
  if (value === null || value === undefined || value === "") return "—";
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return "—";
  return `${parsed.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} ${currency || "XAF"}`;
};

export const dateTimeText = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

/** "il y a 3 h" / "3 h ago" */
export const timeAgo = (value: string, lang: "en" | "fr") => {
  const seconds = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  const units: [number, string, string][] = [
    [60, "s", "s"],
    [60, "min", "min"],
    [24, "h", "h"],
    [30, "d", "j"],
    [12, "mo", "mois"],
  ];

  let amount = seconds;
  let index = 0;
  while (index < units.length - 1 && amount >= units[index][0]) {
    amount /= units[index][0];
    index += 1;
  }

  const rounded = Math.max(1, Math.floor(amount));
  const unit =
    lang === "fr"
      ? units[Math.max(0, index - 0)][2]
      : units[Math.max(0, index - 0)][1];
  const label =
    index === 0 ? (lang === "fr" ? "à l'instant" : "just now") : null;

  if (label) return label;
  return lang === "fr" ? `il y a ${rounded} ${unit}` : `${rounded} ${unit} ago`;
};
