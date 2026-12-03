import TransferList from "@/components/branch-transfer/TransferList";
import { Suspense } from "react";

export default function TransfersPage() {
  return (
    <Suspense fallback={null}>
      <TransferList />
    </Suspense>
  );
}
