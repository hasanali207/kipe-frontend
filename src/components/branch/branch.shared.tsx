"use client";

// Change this one line if your dashboard route prefix is different.
export const BRANCH_BASE_PATH = "/dashboard/branches";

export const BRANCH_TYPE_OPTIONS = ["BRANCH", "HUB", "WAREHOUSE"] as const;

export type BranchType = (typeof BRANCH_TYPE_OPTIONS)[number];

export type Branch = {
  id: string;
  code: string;
  name: string;
  type: BranchType;
  country: string;
  city: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  contactPerson?: string | null;
  isActive: boolean;
  createdAt: string;
  _count?: { staff: number; locations: number };
};

export function BranchTypeBadge({ value }: { value: string }) {
  const styles: Record<string, string> = {
    BRANCH: "bg-blue-50 text-blue-700",
    HUB: "bg-violet-50 text-violet-700",
    WAREHOUSE: "bg-amber-50 text-amber-700",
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
