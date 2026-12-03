import PackageForm from "@/components/package/PackageForm";
import { Suspense } from "react";

export default function CreatePackagePage() {
  return (
    <Suspense fallback={null}>
      <PackageForm mode="create" />
    </Suspense>
  );
}
