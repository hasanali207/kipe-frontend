import AccountRequestList from "@/components/customer/AccountRequestList";
import { Suspense } from "react";

export default function AccountRequestsPage() {
  return (
    <Suspense fallback={null}>
      <AccountRequestList />
    </Suspense>
  );
}
