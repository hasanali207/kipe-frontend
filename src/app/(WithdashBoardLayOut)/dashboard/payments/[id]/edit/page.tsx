import PaymentForm from "@/components/billing/PaymentForm";
import { Suspense } from "react";

export default function EditPaymentPage() {
  return (
    <Suspense fallback={null}>
      <PaymentForm mode="edit" />
    </Suspense>
  );
}
