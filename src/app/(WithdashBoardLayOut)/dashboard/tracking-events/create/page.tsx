import TrackingEventForm from "@/components/tracking-event/TrackingEventForm";
import { Suspense } from "react";

export default function CreateTrackingEventPage() {
  return (
    <Suspense fallback={null}>
      <TrackingEventForm mode="create" />
    </Suspense>
  );
}
