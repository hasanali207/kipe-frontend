"use client";

import api from "@/lib/axios";
import { unwrapList } from "@/components/shared/crud-ui";
import { useEffect, useState } from "react";

export type BranchOption = { id: string; code: string; name: string };

// Loads branches for dropdowns (first 100, sorted by name)
export default function useBranchOptions(activeOnly = false) {
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    api
      .get("/api/v1/branches", {
        params: {
          page: 1,
          limit: 100,
          sortBy: "name",
          sortOrder: "asc",
          isActive: activeOnly ? "true" : undefined,
        },
      })
      .then((res) => {
        if (!cancelled) setBranches(unwrapList(res));
      })
      .catch(() => {
        if (!cancelled) setBranches([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeOnly]);

  return { branches, loading };
}
