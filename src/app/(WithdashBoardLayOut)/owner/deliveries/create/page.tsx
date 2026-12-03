import DeliveryForm from "@/components/delivery/DeliveryForm";
import { Suspense } from "react";

export default function CreateDeliveryPage() {
  return (
    <Suspense fallback={null}>
      <DeliveryForm mode="create" />
    </Suspense>
  );
}
