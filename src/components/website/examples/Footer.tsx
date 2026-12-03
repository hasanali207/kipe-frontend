"use client";

// EXAMPLE footer built only from dashboard data: logo, text, contact, hours, social links.
// Use it as is, or copy the parts you need into components/shared/footer.tsx.
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { useWebsite } from "../WebsiteProvider";

const SOCIAL_LABEL: Record<string, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  x: "X",
  youtube: "YouTube",
  tiktok: "TikTok",
};

export default function Footer() {
  const { settings, section } = useWebsite();
  const about = section("global.footer");
  const socials = Object.entries(settings.socialLinks ?? {}).filter(([, url]) => !!url);
  const logo = settings.logoDarkUrl || settings.logoUrl;

  return (
    <footer className="bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-3">
        <div>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt={settings.companyName} className="h-10 w-auto" />
          ) : (
            <p className="text-lg font-bold text-white">{settings.companyName}</p>
          )}
          {about?.body && <p className="mt-4 text-sm leading-6 text-slate-400">{about.body}</p>}
        </div>

        <div className="space-y-3 text-sm">
          <p className="font-semibold text-white">Contact</p>
          {settings.phone && (
            <a href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-2 hover:text-white">
              <Phone size={15} /> {settings.phone}
            </a>
          )}
          {settings.email && (
            <a href={`mailto:${settings.email}`} className="flex items-center gap-2 hover:text-white">
              <Mail size={15} /> {settings.email}
            </a>
          )}
          {settings.address && (
            <p className="flex items-start gap-2">
              <MapPin size={15} className="mt-0.5 shrink-0" /> {settings.address}
            </p>
          )}
          {settings.businessHours && (
            <p className="flex items-center gap-2">
              <Clock size={15} /> {settings.businessHours}
            </p>
          )}
        </div>

        <div className="space-y-3 text-sm">
          <p className="font-semibold text-white">Quick links</p>
          <Link href="/tracking" className="block hover:text-white">Track a shipment</Link>
          <Link href="/open-account" className="block hover:text-white">Open a business account</Link>
          <Link href="/login" className="block hover:text-white">Sign in</Link>
          {socials.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-2">
              {socials.map(([name, url]) => (
                <a key={name} href={url as string} target="_blank" rel="noreferrer" className="hover:text-white">
                  {SOCIAL_LABEL[name] ?? name}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      <p className="border-t border-white/10 py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {settings.companyName}. All rights reserved.
      </p>
    </footer>
  );
}
