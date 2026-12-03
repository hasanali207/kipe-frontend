import AuditLogList from "@/components/audit-log/AuditLogList";
import { Suspense } from "react";

export default function AuditLogsPage() {
  return (
    <Suspense fallback={null}>
      <AuditLogList />
    </Suspense>
  );
}
