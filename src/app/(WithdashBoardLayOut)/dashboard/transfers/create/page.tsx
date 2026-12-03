import TransferForm from "@/components/branch-transfer/TransferForm";
import { Suspense } from "react";

export default function CreateTransferPage() {
  return (
    <Suspense fallback={null}>
      <TransferForm mode="create" />
    </Suspense>
  );
}
