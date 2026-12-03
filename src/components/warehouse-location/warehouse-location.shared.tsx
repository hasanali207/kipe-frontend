"use client";

// Change this one line if your dashboard route prefix is different.
export const WAREHOUSE_LOCATION_BASE_PATH = "/dashboard/warehouse-locations";

export type WarehouseLocation = {
  id: string;
  branchId: string;
  code: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  branch?: { id: string; code: string; name: string; type?: string };
  _count?: { packages: number };
};
