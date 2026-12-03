import ChargeForm from "@/components/billing/ChargeForm";
import { Suspense } from "react";

export default function CreateChargePage() {
  return (
    <Suspense fallback={null}>
      <ChargeForm mode="create" />
    </Suspense>
  );
}
