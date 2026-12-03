import ShipmentList from "@/components/shipment/ShipmentList";
import { Suspense } from "react";

export default function ShipmentsPage() {
  return (
    <Suspense fallback={null}>
      <ShipmentList />
    </Suspense>
  );
}
