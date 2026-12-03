import TrackingEventList from "@/components/tracking-event/TrackingEventList";
import { Suspense } from "react";

export default function TrackingEventsPage() {
  return (
    <Suspense fallback={null}>
      <TrackingEventList />
    </Suspense>
  );
}
