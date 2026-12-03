"use client";

import api from "@/lib/axios";
import { Send } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

// Put this on the customer page (e.g. next to Save on /dashboard/customers/[id]/edit):
//   <InviteToPortalButton customerId={customer.id} hasEmail={!!customer.email} />
// Emails the customer a link to set a password for the customer portal.
// Clicking it again re-sends the link (or a reset link if they already set up their account).
export default function InviteToPortalButton({
  customerId,
  hasEmail,
}: {
  customerId: string;
  hasEmail: boolean;
}) {
  const [sending, setSending] = useState(false);

  const invite = async () => {
    setSending(true);

    try {
      const res = await api.post("/api/v1/auth/invite-customer", { customerId });
      toast.success(res?.data?.message || "Invite sent");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Could not send the invite");
    } finally {
      setSending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={invite}
      disabled={sending || !hasEmail}
      title={hasEmail ? "Email the customer a link to the customer portal" : "Add an email address first"}
      className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Send size={16} />
      {sending ? "Sending..." : "Invite to portal"}
    </button>
  );
}
