import DeliveryList from "@/components/delivery/DeliveryList";
import { Suspense } from "react";

export default function DeliveriesPage() {
  return (
    <Suspense fallback={null}>
      <DeliveryList />
    </Suspense>
  );
}
