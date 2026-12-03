import InvoiceForm from "@/components/billing/InvoiceForm";
import { Suspense } from "react";

export default function EditInvoicePage() {
  return (
    <Suspense fallback={null}>
      <InvoiceForm mode="edit" />
    </Suspense>
  );
}
