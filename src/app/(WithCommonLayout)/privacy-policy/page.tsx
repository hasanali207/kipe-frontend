import LegalPage from "@/components/public/LegalPage";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Politique de confidentialité" };

export default function Page() {
  return <LegalPage sectionKey="legal.privacy" />;
}
