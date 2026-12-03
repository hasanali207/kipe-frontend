import ChargeList from "@/components/billing/ChargeList";
import { Suspense } from "react";

export default function ChargesPage() {
  return (
    <Suspense fallback={null}>
      <ChargeList />
    </Suspense>
  );
}
