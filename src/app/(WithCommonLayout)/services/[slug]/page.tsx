import ServiceDetail from "@/components/public/ServiceDetail";
import { getWebsite } from "@/lib/website";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

// Known service pages (each one is a section "service.<slug>" in Dashboard → Website)
const KNOWN = [
  "air-freight",
  "sea-freight",
  "road-transport",
  "customs",
  "logistics",
];

type Props = { params: Promise<{ slug: string }> };

const exists = async (slug: string) => {
  const website = await getWebsite();
  const section = website.sections[`service.${slug}`];

  // API down: only the built-in pages
  if (!website.live)
    return KNOWN.includes(slug) ? { title: null, subtitle: null } : null;

  return section && section.isVisible ? section : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const section = await exists(slug);

  return {
    title: section?.title || "Service",
    description: section?.subtitle || undefined,
  };
}

export function generateStaticParams() {
  return KNOWN.map((slug) => ({ slug }));
}

export default async function Page({ params }: Props) {
  const { slug } = await params;

  if (!(await exists(slug))) notFound();

  return <ServiceDetail slug={slug} />;
}
