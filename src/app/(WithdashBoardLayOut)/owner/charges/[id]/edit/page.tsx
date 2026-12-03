import ChargeForm from "@/components/billing/ChargeForm";
import { Suspense } from "react";

export default function EditChargePage() {
  return (
    <Suspense fallback={null}>
      <ChargeForm mode="edit" />
    </Suspense>
  );
}
