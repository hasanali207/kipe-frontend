"use client";

import { useLang } from "../Homepages/LanguageProvider";

// Change this one line if your dashboard route prefix is different.
export const CUSTOMER_BASE_PATH = "/dashboard/customers";

export type Customer = {
  id: string;
  customerNumber: string;
  name: string;
  companyName?: string | null;
  phone: string;
  whatsapp?: string | null;
  email?: string | null;
  country?: string | null;
  city?: string | null;
  address?: string | null;
  notes?: string | null;
  isFrequent: boolean;
  isActive: boolean;
  createdAt: string;
  _count?: { sentShipments: number; receivedShipments: number };
};

export function FrequentBadge() {
  const { t } = useLang();

  return (
    <span className="ml-2 inline-flex whitespace-nowrap rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
      {t("★ Frequent", "★ Régulier")}
    </span>
  );
}
