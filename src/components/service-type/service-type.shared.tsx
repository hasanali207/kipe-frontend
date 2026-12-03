"use client";

// Change this one line if your dashboard route prefix is different.
export const SERVICE_TYPE_BASE_PATH = "/dashboard/service-types";

export const CARGO_MODE_OPTIONS = ["AIR", "SEA", "ROAD", "MULTIMODAL"] as const;
export const PRICING_TYPE_OPTIONS = ["WEIGHT_BASED", "FLAT"] as const;

export type CargoMode = (typeof CARGO_MODE_OPTIONS)[number];
export type PricingType = (typeof PRICING_TYPE_OPTIONS)[number];

// Decimal columns arrive from the API as strings
type Money = string | number;

export type ServiceType = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  cargoMode: CargoMode;
  pricingType: PricingType;
  baseCharge: Money;
  perKgRate: Money;
  minCharge: Money;
  handlingFee: Money;
  insuranceRatePercent: Money;
  estimatedDays?: number | null;
  isActive: boolean;
  createdAt: string;
  _count?: { shipments: number };
};

export const money = (value: Money | null | undefined) =>
  Number(value ?? 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const pricingSummary = (s: ServiceType) =>
  s.pricingType === "FLAT"
    ? `Flat · ${money(s.baseCharge)}`
    : `${money(s.baseCharge)} + ${money(s.perKgRate)} / kg`;

export function CargoModeBadge({ value }: { value: string }) {
  const styles: Record<string, string> = {
    AIR: "bg-sky-50 text-sky-700",
    SEA: "bg-indigo-50 text-indigo-700",
    ROAD: "bg-amber-50 text-amber-700",
    MULTIMODAL: "bg-violet-50 text-violet-700",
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
