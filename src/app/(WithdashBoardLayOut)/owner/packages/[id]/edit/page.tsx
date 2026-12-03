import PackageForm from "@/components/package/PackageForm";
import { Suspense } from "react";

export default function EditPackagePage() {
  return (
    <Suspense fallback={null}>
      <PackageForm mode="edit" />
    </Suspense>
  );
}
