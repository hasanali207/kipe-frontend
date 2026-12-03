import PackageList from "@/components/package/PackageList";
import { Suspense } from "react";

export default function PackagesPage() {
  return (
    <Suspense fallback={null}>
      <PackageList />
    </Suspense>
  );
}
