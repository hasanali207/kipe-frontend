import InvoiceForm from "@/components/billing/InvoiceForm";
import { Suspense } from "react";

export default function CreateInvoicePage() {
  return (
    <Suspense fallback={null}>
      <InvoiceForm mode="create" />
    </Suspense>
  );
}
