import { redirect } from "next/navigation";

// Online card payment is not used by COTEX (it came from an older template).
// Invoices and payments are in the customer area; this address now opens tracking.
export default function PayPage() {
  redirect("/tracking");
}
