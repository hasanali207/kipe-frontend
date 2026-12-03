import PublicTrackingPage from "@/components/public-tracking/PublicTrackingPage";
import { Suspense } from "react";

// Public page: do not put this route behind the dashboard layout / login redirect.
export default function TrackPage() {
  return (
    <Suspense fallback={null}>
      <PublicTrackingPage embedded />
    </Suspense>
  );
}
