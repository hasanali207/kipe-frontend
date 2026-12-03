"use client";

import { useLang } from "../Homepages/LanguageProvider";

// Change this one line if your dashboard route prefix is different.
export const STATUS_SETTING_BASE_PATH = "/dashboard/settings/statuses";

export type StatusSetting = {
  id: string;
  status: string;
  label: string;
  publicLabel?: string | null;
  description?: string | null;
  color?: string | null;
  sortOrder: number;
  isException: boolean;
  isPublicVisible: boolean;
  isActive: boolean;
  notifyCustomer: boolean;
};

export function ColorDot({ color }: { color?: string | null }) {
  return (
    <span
      className="inline-block h-3 w-3 shrink-0 rounded-full border border-slate-200"
      style={{ backgroundColor: color || "#CBD5E1" }}
    />
  );
}

export function YesNo({ value }: { value: boolean }) {
  const { t } = useLang();

  return (
    <span className={value ? "font-semibold text-emerald-600" : "text-slate-400"}>
      {value ? t("Yes", "Oui") : t("No", "Non")}
    </span>
  );
}
