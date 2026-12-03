import InvoiceList from "@/components/billing/InvoiceList";
import { Suspense } from "react";

export default function InvoicesPage() {
  return (
    <Suspense fallback={null}>
      <InvoiceList />
    </Suspense>
  );
}
