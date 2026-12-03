import NotificationSendForm from "@/components/notification/NotificationSendForm";
import { Suspense } from "react";

export default function SendNotificationPage() {
  return (
    <Suspense fallback={null}>
      <NotificationSendForm />
    </Suspense>
  );
}
