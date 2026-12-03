import PaymentForm from "@/components/billing/PaymentForm";
import { Suspense } from "react";

export default function CreatePaymentPage() {
  return (
    <Suspense fallback={null}>
      <PaymentForm mode="create" />
    </Suspense>
  );
}
