import TrackingEventForm from "@/components/tracking-event/TrackingEventForm";
import { Suspense } from "react";

export default function EditTrackingEventPage() {
  return (
    <Suspense fallback={null}>
      <TrackingEventForm mode="edit" />
    </Suspense>
  );
}
