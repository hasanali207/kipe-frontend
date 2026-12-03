import DeliveryForm from "@/components/delivery/DeliveryForm";
import { Suspense } from "react";

export default function EditDeliveryPage() {
  return (
    <Suspense fallback={null}>
      <DeliveryForm mode="edit" />
    </Suspense>
  );
}
