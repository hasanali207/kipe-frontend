import TransferForm from "@/components/branch-transfer/TransferForm";
import { Suspense } from "react";

export default function EditTransferPage() {
  return (
    <Suspense fallback={null}>
      <TransferForm mode="edit" />
    </Suspense>
  );
}
