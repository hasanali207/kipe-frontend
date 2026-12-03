import QuoteRequestList from "@/components/quote/QuoteRequestList";
import { Suspense } from "react";

export default function QuotesPage() {
  return (
    <Suspense fallback={null}>
      <QuoteRequestList />
    </Suspense>
  );
}
