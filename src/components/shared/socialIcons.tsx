"use client";

import { useWebsite } from "@/components/website/WebsiteProvider";
import { externalUrl } from "@/lib/website";
import type { IconType } from "react-icons";
import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaTiktok,
  FaTwitter,
  FaYoutube,
} from "react-icons/fa";

// Social links from Dashboard → Website → Brand & Contact → Social media
const NETWORKS: { key: string; label: string; icon: IconType }[] = [
  { key: "facebook", label: "Facebook", icon: FaFacebookF },
  { key: "instagram", label: "Instagram", icon: FaInstagram },
  { key: "linkedin", label: "LinkedIn", icon: FaLinkedinIn },
  { key: "x", label: "X", icon: FaTwitter },
  { key: "youtube", label: "YouTube", icon: FaYoutube },
  { key: "tiktok", label: "TikTok", icon: FaTiktok },
];

export default function SocialIcons({
  className = "",
  itemClassName = "flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition hover:-translate-y-1 hover:bg-[#e5007d] hover:ring-[#e5007d]",
}: {
  className?: string;
  itemClassName?: string;
}) {
  const { settings } = useWebsite();
  const links = settings.socialLinks ?? {};

  const items = NETWORKS.filter((network) => links[network.key]);

  if (!items.length) return null;

  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      {items.map(({ key, label, icon: Icon }) => (
        <a
          key={key}
          href={externalUrl(links[key])}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={label}
          className={itemClassName}
        >
          <Icon size={16} />
        </a>
      ))}
    </div>
  );
}
