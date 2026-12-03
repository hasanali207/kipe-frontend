import ContactPage from "@/components/public/ContactPage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contactez COTEX Cameroun à Akwa-Douala : demandez une cotation pour votre fret aérien, maritime ou routier.",
};

export default function Page() {
  return <ContactPage />;
}
