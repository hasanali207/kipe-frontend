import { redirect } from "next/navigation";

// See ../page.tsx: card payment from an older template, not used by COTEX.
export default function PayShipmentPage() {
  redirect("/tracking");
}
