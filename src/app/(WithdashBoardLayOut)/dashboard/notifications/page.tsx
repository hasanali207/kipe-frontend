import NotificationList from "@/components/notification/NotificationList";
import { Suspense } from "react";

export default function NotificationsPage() {
  return (
    <Suspense fallback={null}>
      <NotificationList />
    </Suspense>
  );
}
