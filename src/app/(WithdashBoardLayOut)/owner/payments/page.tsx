import PaymentList from "@/components/billing/PaymentList";
import { Suspense } from "react";

export default function PaymentsPage() {
  return (
    <Suspense fallback={null}>
      <PaymentList />
    </Suspense>
  );
}
