import LegalPage from "@/components/public/LegalPage";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Conditions d'utilisation" };

export default function Page() {
  return <LegalPage sectionKey="legal.terms" />;
}
