"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import { PageHero, PillShapes } from "@/components/Homepages/parts";
import Quote from "@/components/Homepages/Quote";
import SocialIcons from "@/components/shared/socialIcons";
import { useSection, useWebsite } from "@/components/website/WebsiteProvider";
import { telLink, whatsappLink } from "@/lib/website";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

const DEFAULT_ADDRESS = "Kipe Diamond Plaza Road, Conakry, Guinée";
const ACCENTS = ["#e5007d", "#00bfe0", "#fbb417", "#0a1a44"];

// Dashboard → Website → Contact (texts) + Brand & Contact (details, map)
export default function ContactPage() {
  const { t } = useLang();
  const { settings } = useWebsite();
  const section = useSection("contact.main");

  const cards = [
    settings.phone && {
      icon: Phone,
      title: t("Call us", "Appelez-nous"),
      value: settings.phone,
      href: telLink(settings.phone),
    },
    settings.whatsapp && {
      icon: MessageCircle,
      title: "WhatsApp",
      value: settings.whatsapp,
      href: whatsappLink(settings.whatsapp),
    },
    settings.email && {
      icon: Mail,
      title: t("Write to us", "Écrivez-nous"),
      value: settings.email,
      href: `mailto:${settings.email}`,
    },
    {
      icon: Clock,
      title: t("Opening hours", "Horaires"),
      value: settings.businessHours || t("Mon - Sat : 9:00 - 17:00", "Lun - Sam : 9:00 - 17:00"),
      href: undefined,
    },
  ].filter(Boolean) as {
    icon: typeof Phone;
    title: string;
    value: string;
    href?: string;
  }[];

  const mapQuery = encodeURIComponent(settings.address || "Kipe, Conakry, Guinée");
  const mapUrl = settings.mapEmbedUrl || `https://www.google.com/maps?q=${mapQuery}&output=embed`;

  return (
    <>
      <PageHero
        eyebrow={section.text("subtitle", t("Contact Us", "Contactez-nous"))}
        title={section.text(
          "title",
          t("Let's talk about your *logistics project*", "Parlons de votre *projet logistique*"),
        )}
        text={section.text(
          "body",
          t(
            "Our team in Conakry answers Monday to Saturday, 9:00 to 17:00.",
            "Notre équipe à Conakry vous répond du lundi au samedi, de 9h à 17h.",
          ),
        )}
      />

      <section className="relative z-10 -mt-10 px-5 sm:px-8 lg:px-10">
        <div className="mx-auto grid max-w-[1400px] gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card, index) => {
            const Icon = card.icon;
            const body = (
              <div className="group flex h-full items-center gap-4 rounded-full bg-white py-2.5 pl-2.5 pr-6 shadow-[0_15px_40px_rgba(10,26,68,0.12)] ring-1 ring-[#0a1a44]/5 transition-all duration-300 hover:-translate-y-1">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: ACCENTS[index % ACCENTS.length] }}
                >
                  <Icon size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                    {card.title}
                  </span>
                  <span className="block break-words text-sm font-bold text-[#0a1a44]">{card.value}</span>
                </span>
              </div>
            );

            return card.href ? (
              <a
                key={card.title}
                href={card.href}
                target={card.href.startsWith("http") ? "_blank" : undefined}
                rel={card.href.startsWith("http") ? "noopener noreferrer" : undefined}
              >
                {body}
              </a>
            ) : (
              <div key={card.title}>{body}</div>
            );
          })}
        </div>
      </section>

      <Quote />

      <section className="bg-[#f7f5fb] px-5 pb-20 sm:px-8 lg:px-10">
        <div className="mx-auto grid max-w-[1400px] gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="relative isolate flex flex-col justify-center overflow-hidden rounded-[36px] bg-[#0a1a44] p-8 text-white">
            <PillShapes className="-bottom-20 -right-20 -z-10 h-64 w-64 opacity-30 blur-sm" />
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e5007d]">
              <MapPin size={22} />
            </span>
            <h2 className="mt-5 text-2xl font-extrabold">{t("Visit us", "Rendez-nous visite")}</h2>
            <p className="mt-3 text-base leading-7 text-white/75">{settings.address || DEFAULT_ADDRESS}</p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-[#0a1a44] transition hover:-translate-y-0.5 hover:bg-[#fbb417]"
            >
              <MapPin size={16} />
              {t("Open in Google Maps", "Ouvrir dans Google Maps")}
            </a>
            <SocialIcons className="mt-8" />
          </div>

          <div className="overflow-hidden rounded-[36px] bg-slate-100 shadow-sm ring-1 ring-[#0a1a44]/5">
            <iframe
              title={t("Map", "Carte")}
              src={mapUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-[380px] w-full border-0 lg:h-full lg:min-h-[420px]"
            />
          </div>
        </div>
      </section>
    </>
  );
}
