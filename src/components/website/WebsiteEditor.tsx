"use client";

import { useLang } from "@/components/Homepages/LanguageProvider";
import {
  ConfirmDialog,
  Field,
  Modal,
  PageHeader,
  buttonClass,
  cardClass,
  errorMessage,
  inputClass,
  secondaryButton,
} from "@/components/shared/crud-ui";
import WebsiteIcon, {
  WEBSITE_ICON_NAMES,
} from "@/components/website/WebsiteIcon";
import api from "@/lib/axios";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  ImageIcon,
  Languages,
  Loader2,
  Megaphone,
  Palette,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Share2,
  Trash2,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";

// =====================================================================
// Dashboard → Website: everything visitors see on the public site.
// Backend: modules/website (GET /admin, PATCH /settings, PUT/DELETE /sections/:key, /media)
// =====================================================================

const API = "/api/v1/website";

type ItemField = "icon" | "title" | "text" | "value" | "imageUrl" | "url";
type SectionField =
  | "title"
  | "subtitle"
  | "body"
  | "imageUrl"
  | "buttonText"
  | "buttonUrl"
  | "items";
type Item = Partial<Record<ItemField, string>>;

type SectionDraft = {
  title?: string | null;
  subtitle?: string | null;
  body?: string | null;
  imageUrl?: string | null;
  buttonText?: string | null;
  buttonUrl?: string | null;
  items?: Item[] | null;
  isVisible?: boolean;
};

type Definition = {
  key: string;
  page: string;
  label: string;
  help?: string;
  fields: SectionField[];
  itemLabel?: string;
  itemFields?: ItemField[];
  maxItems?: number;
  defaults: SectionDraft;
  defaultsEn?: SectionDraft;
};

type SavedSection = SectionDraft & {
  id: string;
  key: string;
  locale: string;
  updatedAt: string;
};
type Settings = Record<string, any> & {
  socialLinks?: Record<string, string | null>;
};
type Media = {
  id: string;
  url: string;
  fileName: string;
  size: number;
  alt?: string | null;
  createdAt: string;
};

type AdminData = {
  settings: Settings;
  definitions: Definition[];
  sections: SavedSection[];
  icons: string[];
  locales: string[];
};

type Tab = "brand" | "sections" | "seo" | "media";

const MAIN_LOCALE = "FR";
const LOCALE_LABEL: Record<string, string> = { FR: "Français", EN: "English" };

// where each page group can be seen on the website
const PAGE_LINK: Record<string, string> = {
  "All pages": "/",
  Home: "/",
  About: "/about",
  "About & Contact": "/about",
  Contact: "/contact",
  "Service pages": "/services",
  "Purchasing center": "/purchase",
  Legal: "/privacy-policy",
};

const PAGE_LABEL: Record<string, [string, string]> = {
  "All pages": ["All pages", "Toutes les pages"],
  Home: ["Home", "Accueil"],
  About: ["About", "À propos"],
  "About & Contact": ["About & Contact", "À propos & Contact"],
  Contact: ["Contact", "Contact"],
  "Service pages": ["Service pages", "Pages services"],
  "Purchasing center": ["Purchasing center", "Centrale d'achat"],
  Legal: ["Legal", "Mentions légales"],
};

const SOCIALS = [
  { key: "facebook", label: "Facebook" },
  { key: "instagram", label: "Instagram" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "x", label: "X (Twitter)" },
  { key: "youtube", label: "YouTube" },
  { key: "tiktok", label: "TikTok" },
];

// French names and help for each section (the backend definitions are in English)
const SECTION_FR: Record<string, [string, string?]> = {
  "global.announcement": [
    "Bandeau d'annonce",
    "Fine barre au-dessus du menu, ex. horaires de fêtes ou promotion. Masquée tant que vous ne l'activez pas.",
  ],
  "global.footer": [
    "Pied de page",
    "Texte sur l'entreprise et bandeau d'appel en bas de chaque page. Téléphones, e-mail et adresse viennent de Marque & contact.",
  ],
  "home.hero": [
    "Diaporama d'accueil",
    "Chaque diapositive a un titre, un court texte et une photo (1920×900 ou plus). La petite étiquette et les boutons sont communs à toutes les diapositives.",
  ],
  "home.highlights": ["Cartes sous le diaporama"],
  "home.facts": ["Bandeau des chiffres"],
  "home.about": ["À propos (accueil)"],
  "home.services": [
    "Grille des services",
    "Cartes de l'accueil et de la page Services. Reliez chaque carte à sa page, ex. /services/air-freight.",
  ],
  "home.expertise": [
    "Notre expertise (onglets + photo)",
    "Chaque point affiche son texte au survol ; sa ligne courte (champ Chiffre / ligne courte) s'affiche sur la photo.",
  ],
  "home.strengths": ["Nos points forts"],
  "home.vision": ["Pourquoi KIPE O-TIME (vision & mission)"],
  "home.process": ["Comment ça marche"],
  "home.quote": [
    "Formulaire de cotation",
    "Textes autour du formulaire (accueil et contact). Les demandes arrivent dans Tableau de bord → Demandes de cotation.",
  ],
  "about.main": ["Page À propos"],
  "cta.quote": ["Bandeau d'appel à l'action"],
  "services.page": [
    "Introduction de la page Services",
    "Haut de /services. Les cartes viennent de Accueil → Grille des services.",
  ],
  "service.air-freight": ["Fret aérien"],
  "service.sea-freight": ["Fret maritime"],
  "service.road-transport": ["Transport routier"],
  "service.customs": ["Dédouanement"],
  "service.logistics": ["Logistique & entreposage"],
  "purchase.main": ["Page Centrale d'achat"],
  "contact.main": [
    "Introduction de la page Contact",
    "Téléphones, e-mail, adresse et horaires viennent de Marque & contact.",
  ],
  "legal.privacy": [
    "Politique de confidentialité",
    "Un paragraphe par ligne. Une ligne qui commence par ## devient un titre.",
  ],
  "legal.terms": [
    "Conditions d'utilisation",
    "Un paragraphe par ligne. Une ligne qui commence par ## devient un titre.",
  ],
};
const SERVICE_PAGE_HELP_FR =
  "Affiché sur la page du service (/services/...). La carte de l'accueil vient de Accueil → Grille des services.";

const ITEM_FR: Record<string, string> = {
  Block: "Bloc",
  Card: "Carte",
  Category: "Catégorie",
  Fact: "Chiffre",
  Feature: "Atout",
  Point: "Point",
  Service: "Service",
  Slide: "Diapositive",
  Step: "Étape",
  Strength: "Point fort",
  Value: "Valeur",
  Item: "Élément",
};

const siteUrl = () =>
  typeof window !== "undefined" ? window.location.origin : "";

const defaultsFor = (definition: Definition, locale: string): SectionDraft =>
  locale === "EN" && definition.defaultsEn
    ? { ...definition.defaults, ...definition.defaultsEn }
    : definition.defaults;

const pageOfSection = (definition: Definition) => {
  if (definition.key.startsWith("service."))
    return `/services/${definition.key.slice("service.".length)}`;
  if (definition.key === "legal.terms") return "/terms";
  return PAGE_LINK[definition.page] ?? "/";
};

// =====================================================================
// IMAGE FIELD: preview + paste a link + upload + choose from the library
// =====================================================================

function ImageField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value?: string | null;
  onChange: (url: string) => void;
  hint?: string;
}) {
  const { t } = useLang();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [picking, setPicking] = useState(false);
  const [library, setLibrary] = useState<Media[]>([]);

  const upload = async (file?: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error(
        t("Image must be 5 MB or smaller", "L'image doit faire 5 Mo maximum"),
      );
      return;
    }

    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await api.post(`${API}/media`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onChange(res.data.data.url);
      toast.success(t("Image uploaded", "Image envoyée"));
    } catch (error) {
      toast.error(errorMessage(error, t("Upload failed", "Échec de l'envoi")));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const openLibrary = async () => {
    setPicking(true);
    try {
      const res = await api.get(`${API}/media`);
      setLibrary(res.data.data ?? []);
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t("Could not load images", "Impossible de charger les images"),
        ),
      );
    }
  };

  return (
    <div>
      <p className="text-sm font-semibold text-slate-700">{label}</p>
      <div className="mt-1.5 flex items-start gap-3">
        <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)] bg-[length:14px_14px]">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-contain" />
          ) : (
            <ImageIcon size={22} className="text-slate-300" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <input
            className={`${inputClass} mt-0`}
            value={value ?? ""}
            placeholder={t(
              "https://... or /images/photo.jpg",
              "https://... ou /images/photo.jpg",
            )}
            onChange={(e) => onChange(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`${secondaryButton} h-9 px-3 text-xs`}
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Upload size={14} />
              )}
              {t("Upload", "Envoyer")}
            </button>
            <button
              type="button"
              className={`${secondaryButton} h-9 px-3 text-xs`}
              onClick={() => void openLibrary()}
            >
              <ImageIcon size={14} />
              {t("Library", "Bibliothèque")}
            </button>
            {value && (
              <button
                type="button"
                className={`${secondaryButton} h-9 px-3 text-xs hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600`}
                onClick={() => onChange("")}
              >
                <Trash2 size={14} />
                {t("Remove", "Retirer")}
              </button>
            )}
          </div>
          {hint && <p className="text-xs text-slate-400">{hint}</p>}
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/x-icon"
        className="hidden"
        onChange={(e) => void upload(e.target.files?.[0])}
      />

      {picking && (
        <Modal
          size="xl"
          title={t("Choose an image", "Choisir une image")}
          onClose={() => setPicking(false)}
        >
          {library.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {t(
                "No images yet. Upload one first.",
                "Aucune image. Envoyez-en une d'abord.",
              )}
            </p>
          ) : (
            <div className="grid max-h-[60vh] grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
              {library.map((media) => (
                <button
                  key={media.id}
                  type="button"
                  onClick={() => {
                    onChange(media.url);
                    setPicking(false);
                  }}
                  className="aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition hover:ring-2 hover:ring-[#e5007d]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={media.url}
                    alt={media.alt ?? ""}
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

// =====================================================================
// LIST OF ITEMS (slides, services, steps ...)
// =====================================================================

function ItemsEditor({
  items,
  onChange,
  fields,
  itemLabel,
  maxItems,
  icons,
}: {
  items: Item[];
  onChange: (items: Item[]) => void;
  fields: ItemField[];
  itemLabel: string;
  maxItems?: number;
  icons: string[];
}) {
  const { t } = useLang();

  const label: Record<ItemField, string> = {
    icon: t("Icon", "Icône"),
    title: t("Title", "Titre"),
    text: t("Text", "Texte"),
    value: t("Number / short line", "Chiffre / ligne courte"),
    imageUrl: t("Image", "Image"),
    url: t("Link", "Lien"),
  };

  const update = (index: number, field: ItemField, value: string) =>
    onChange(
      items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );

  const move = (index: number, by: number) => {
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(index + by, 0, moved);
    onChange(next);
  };

  const full = maxItems !== undefined && items.length >= maxItems;

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div
          key={index}
          className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-bold text-slate-700">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-xs text-[#e5007d] shadow-sm">
                {index + 1}
              </span>
              {itemLabel}
              {item.title ? (
                <span className="truncate font-normal text-slate-400">
                  · {item.title}
                </span>
              ) : null}
            </p>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-white disabled:opacity-30"
                aria-label={t("Move up", "Monter")}
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === items.length - 1}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-white disabled:opacity-30"
                aria-label={t("Move down", "Descendre")}
              >
                <ArrowDown size={15} />
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== index))}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-500 hover:bg-white"
                aria-label={t("Remove", "Retirer")}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((field) => {
              if (field === "icon") {
                return (
                  <Field key={field} label={label.icon}>
                    <div className="flex items-center gap-2">
                      <span className="mt-1.5 flex h-[42px] w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#e5007d]">
                        <WebsiteIcon name={item.icon} size={19} />
                      </span>
                      <select
                        className={inputClass}
                        value={item.icon ?? ""}
                        onChange={(e) => update(index, "icon", e.target.value)}
                      >
                        <option value="">—</option>
                        {icons.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </Field>
                );
              }

              if (field === "imageUrl") {
                return (
                  <div key={field} className="sm:col-span-2">
                    <ImageField
                      label={label.imageUrl}
                      value={item.imageUrl}
                      onChange={(url) => update(index, "imageUrl", url)}
                    />
                  </div>
                );
              }

              if (field === "text") {
                return (
                  <div key={field} className="sm:col-span-2">
                    <Field label={label.text}>
                      <textarea
                        className={`${inputClass} min-h-20 resize-y`}
                        value={item.text ?? ""}
                        onChange={(e) => update(index, "text", e.target.value)}
                        maxLength={600}
                      />
                    </Field>
                  </div>
                );
              }

              return (
                <Field
                  key={field}
                  label={label[field]}
                  hint={
                    field === "url"
                      ? t(
                          "e.g. /services/air-freight",
                          "ex. /services/air-freight",
                        )
                      : undefined
                  }
                >
                  <input
                    className={inputClass}
                    value={item[field] ?? ""}
                    onChange={(e) => update(index, field, e.target.value)}
                    maxLength={field === "value" ? 40 : 150}
                  />
                </Field>
              );
            })}
          </div>
        </div>
      ))}

      <button
        type="button"
        disabled={full}
        onClick={() => onChange([...items, {}])}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 text-sm font-semibold text-slate-500 transition hover:border-[#e5007d] hover:bg-pink-50 hover:text-[#e5007d] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus size={16} />
        {t("Add", "Ajouter")} {itemLabel.toLowerCase()}
        {maxItems !== undefined && (
          <span className="text-xs text-slate-400">
            ({items.length}/{maxItems})
          </span>
        )}
      </button>
    </div>
  );
}

// =====================================================================
// PAGE
// =====================================================================

export default function WebsiteEditor() {
  const { t, lang } = useLang();
  const fr = lang === "fr";
  const labelOf = (d: Definition) =>
    (fr ? SECTION_FR[d.key]?.[0] : undefined) ?? d.label;
  const helpOf = (d: Definition) =>
    fr
      ? (SECTION_FR[d.key]?.[1] ??
        (d.key.startsWith("service.") ? SERVICE_PAGE_HELP_FR : undefined) ??
        d.help)
      : d.help;
  const itemOf = (label?: string) =>
    fr && label ? (ITEM_FR[label] ?? label) : label;

  const [data, setData] = useState<AdminData | null>(null);
  const [tab, setTab] = useState<Tab>("sections");
  const [saving, setSaving] = useState(false);

  const [settings, setSettings] = useState<Settings>({});

  const [activeKey, setActiveKey] = useState("");
  const [locale, setLocale] = useState(MAIN_LOCALE);
  const [draft, setDraft] = useState<SectionDraft>({});
  const [dirty, setDirty] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [filter, setFilter] = useState("");

  const [media, setMedia] = useState<Media[]>([]);
  const [deleteMedia, setDeleteMedia] = useState<Media | null>(null);
  const mediaFileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get(`${API}/admin`);
      const next: AdminData = res.data.data;
      setData(next);
      setSettings({
        ...next.settings,
        socialLinks: { ...(next.settings.socialLinks ?? {}) },
      });
      setActiveKey(
        (current) =>
          current ||
          next.definitions.find((item) => item.page === "Home")?.key ||
          next.definitions[0]?.key ||
          "",
      );
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t(
            "Could not load the website settings",
            "Impossible de charger le site",
          ),
        ),
      );
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const definition = useMemo(
    () => data?.definitions.find((item) => item.key === activeKey),
    [data, activeKey],
  );

  const savedRow = useCallback(
    (key: string, lang: string) =>
      data?.sections.find((row) => row.key === key && row.locale === lang),
    [data],
  );

  // editor content: this language's row, else (for English) the French row to translate, else the built-in text
  useEffect(() => {
    if (!definition) return;

    const own = savedRow(definition.key, locale);
    const main =
      locale !== MAIN_LOCALE
        ? savedRow(definition.key, MAIN_LOCALE)
        : undefined;
    const source = own ?? main ?? defaultsFor(definition, locale);

    setDraft({
      title: source.title ?? "",
      subtitle: source.subtitle ?? "",
      body: source.body ?? "",
      imageUrl: source.imageUrl ?? "",
      buttonText: source.buttonText ?? "",
      buttonUrl: source.buttonUrl ?? "",
      items: (source.items as Item[] | null) ?? [],
      isVisible: source.isVisible ?? definition.defaults.isVisible ?? true,
    });
    setDirty(false);
  }, [definition, locale, savedRow]);

  const loadMedia = useCallback(async () => {
    try {
      const res = await api.get(`${API}/media`);
      setMedia(res.data.data ?? []);
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t("Could not load images", "Impossible de charger les images"),
        ),
      );
    }
  }, [t]);

  useEffect(() => {
    if (tab === "media") void loadMedia();
  }, [tab, loadMedia]);

  // warn before leaving with unsaved text
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // ---------------- actions ----------------

  const setField = (key: string, value: unknown) =>
    setSettings((prev) => ({ ...prev, [key]: value }));
  const setSocial = (key: string, value: string) =>
    setSettings((prev) => ({
      ...prev,
      socialLinks: { ...(prev.socialLinks ?? {}), [key]: value },
    }));

  const setDraftField = (key: keyof SectionDraft, value: unknown) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const saveSettings = async (fields: string[]) => {
    setSaving(true);
    try {
      const body = Object.fromEntries(
        fields.map((key) => [key, settings[key] ?? ""]),
      );
      const res = await api.patch(`${API}/settings`, body);
      setSettings({
        ...res.data.data,
        socialLinks: { ...(res.data.data.socialLinks ?? {}) },
      });
      toast.success(
        t(
          "Saved. The website updates within a few seconds.",
          "Enregistré. Le site se met à jour dans quelques secondes.",
        ),
      );
    } catch (error) {
      toast.error(
        errorMessage(error, t("Could not save", "Échec de l'enregistrement")),
      );
    } finally {
      setSaving(false);
    }
  };

  const saveSection = async () => {
    if (!definition) return;
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        isVisible: draft.isVisible ?? true,
      };
      for (const field of definition.fields)
        body[field] =
          field === "items" ? (draft.items ?? []) : (draft[field] ?? "");
      await api.put(`${API}/sections/${definition.key}`, body, {
        params: { locale },
      });
      toast.success(
        t(
          `Saved (${LOCALE_LABEL[locale] ?? locale})`,
          `Enregistré (${LOCALE_LABEL[locale] ?? locale})`,
        ),
      );
      setDirty(false);
      await load();
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t(
            "Could not save the section",
            "Impossible d'enregistrer la section",
          ),
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const resetSection = async () => {
    if (!definition) return;
    setSaving(true);
    try {
      await api.delete(`${API}/sections/${definition.key}`, {
        params: { locale },
      });
      toast.success(
        locale === MAIN_LOCALE
          ? t("Back to the original text", "Texte d'origine rétabli")
          : t("Translation removed", "Traduction supprimée"),
      );
      setConfirmReset(false);
      await load();
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t("Could not reset", "Échec de la réinitialisation"),
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const uploadMedia = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      await api.post(`${API}/media`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(t("Image uploaded", "Image envoyée"));
      void loadMedia();
    } catch (error) {
      toast.error(errorMessage(error, t("Upload failed", "Échec de l'envoi")));
    } finally {
      setUploading(false);
      if (mediaFileRef.current) mediaFileRef.current.value = "";
    }
  };

  const removeMedia = async () => {
    if (!deleteMedia) return;
    try {
      await api.delete(`${API}/media/${deleteMedia.id}`);
      toast.success(t("Image deleted", "Image supprimée"));
      setDeleteMedia(null);
      void loadMedia();
    } catch (error) {
      toast.error(
        errorMessage(error, t("Could not delete", "Impossible de supprimer")),
      );
    }
  };

  if (!data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-sm font-medium text-slate-500">
        <Loader2 size={20} className="animate-spin text-[#e5007d]" />
        {t("Loading website settings...", "Chargement du site...")}
      </div>
    );
  }

  // sections grouped by page, with a search box
  const pages = Array.from(new Set(data.definitions.map((item) => item.page)));
  const matches = (item: Definition) =>
    !filter.trim() ||
    `${item.label} ${labelOf(item)} ${item.key} ${item.page}`
      .toLowerCase()
      .includes(filter.trim().toLowerCase());

  const tabs: { id: Tab; label: string; icon: typeof Globe }[] = [
    {
      id: "sections",
      label: t("Pages & sections", "Pages & sections"),
      icon: Globe,
    },
    {
      id: "brand",
      label: t("Brand & contact", "Marque & contact"),
      icon: Palette,
    },
    { id: "seo", label: "SEO", icon: Search },
    { id: "media", label: t("Images", "Images"), icon: ImageIcon },
  ];

  const ownRow = definition ? savedRow(definition.key, locale) : undefined;
  const mainRow = definition
    ? savedRow(definition.key, MAIN_LOCALE)
    : undefined;

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          icon={<Globe size={15} />}
          eyebrow={t("Website", "Site web")}
          title={t("Website content", "Contenu du site web")}
          subtitle={t(
            "Texts, photos, phone numbers and SEO of the public website, in French and English. Changes are live within seconds.",
            "Textes, photos, téléphones et référencement du site public, en français et en anglais. Les changements sont en ligne en quelques secondes.",
          )}
          actions={
            <>
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className={secondaryButton}
              >
                <ExternalLink size={16} />
                {t("View website", "Voir le site")}
              </a>
              <button
                type="button"
                onClick={() => void load()}
                className={secondaryButton}
              >
                <RefreshCw size={16} />
                {t("Refresh", "Actualiser")}
              </button>
            </>
          }
        />

        {/* tabs */}
        <div className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-[0_4px_24px_rgba(15,23,42,0.045)]">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${
                tab === id
                  ? "bg-gradient-to-r from-[#e5007d] to-[#ff3d9e] text-white shadow-md shadow-pink-500/25"
                  : "text-slate-600 hover:bg-pink-50 hover:text-[#e5007d]"
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>

        {/* ---------------- SECTIONS ---------------- */}
        {tab === "sections" && (
          <div className="grid gap-6 xl:grid-cols-[300px_1fr]">
            <aside
              className={`${cardClass} h-fit p-4 sm:p-4 xl:sticky xl:top-24`}
            >
              <div className="relative mb-3">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  className={`${inputClass} mt-0 h-10 pl-9 text-xs`}
                  placeholder={t(
                    "Find a section...",
                    "Chercher une section...",
                  )}
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
              </div>

              <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
                {pages.map((page) => {
                  const items = data.definitions.filter(
                    (item) => item.page === page && matches(item),
                  );
                  if (!items.length) return null;

                  return (
                    <div key={page}>
                      <p className="mb-1 px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                        {t(...(PAGE_LABEL[page] ?? [page, page]))}
                      </p>
                      {items.map((item) => {
                        const fr = savedRow(item.key, "FR");
                        const en = savedRow(item.key, "EN");
                        const hidden =
                          (fr ?? item.defaults).isVisible === false;
                        const active = item.key === activeKey;

                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => {
                              if (
                                dirty &&
                                !window.confirm(
                                  t(
                                    "Leave without saving?",
                                    "Quitter sans enregistrer ?",
                                  ),
                                )
                              )
                                return;
                              setActiveKey(item.key);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${
                              active
                                ? "bg-pink-50 text-[#e5007d] ring-1 ring-pink-200"
                                : "text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            <span className="truncate">{labelOf(item)}</span>
                            <span className="flex shrink-0 items-center gap-1">
                              {hidden && (
                                <EyeOff size={13} className="text-slate-400" />
                              )}
                              {fr && (
                                <span className="rounded bg-pink-100 px-1 text-[9px] font-bold text-pink-700">
                                  FR
                                </span>
                              )}
                              {en && (
                                <span className="rounded bg-emerald-100 px-1 text-[9px] font-bold text-emerald-700">
                                  EN
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </aside>

            {definition && (
              <section className={cardClass}>
                <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                      {t(
                        ...(PAGE_LABEL[definition.page] ?? [
                          definition.page,
                          definition.page,
                        ]),
                      )}
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-slate-800">
                      {labelOf(definition)}
                    </h2>
                    {helpOf(definition) && (
                      <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
                        {helpOf(definition)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-xl bg-slate-100 p-1">
                      {data.locales.map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => {
                            if (
                              dirty &&
                              !window.confirm(
                                t(
                                  "Leave without saving?",
                                  "Quitter sans enregistrer ?",
                                ),
                              )
                            )
                              return;
                            setLocale(lang);
                          }}
                          className={`flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                            locale === lang
                              ? "bg-white text-[#e5007d] shadow-sm"
                              : "text-slate-500 hover:text-slate-800"
                          }`}
                        >
                          <Languages size={13} />
                          {LOCALE_LABEL[lang] ?? lang}
                        </button>
                      ))}
                    </div>

                    <a
                      href={pageOfSection(definition)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${secondaryButton} h-10 px-3 text-xs`}
                    >
                      <Eye size={15} />
                      {t("See on site", "Voir sur le site")}
                    </a>
                  </div>
                </div>

                {/* language status */}
                <div className="mt-4">
                  {locale !== MAIN_LOCALE && !ownRow && (
                    <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                      <Languages size={15} className="mt-0.5 shrink-0" />
                      {mainRow
                        ? t(
                            "No English version saved yet: English visitors see the French text below. Translate it and save.",
                            "Pas encore de version anglaise : les visiteurs anglophones voient le texte français ci-dessous. Traduisez-le et enregistrez.",
                          )
                        : t(
                            "English visitors see the built-in English text below until you save.",
                            "Les visiteurs anglophones voient le texte anglais d'origine ci-dessous.",
                          )}
                    </p>
                  )}
                  {ownRow && (
                    <p className="flex items-center gap-2 text-xs text-slate-400">
                      <Check size={14} className="text-emerald-500" />
                      {t("Saved", "Enregistré le")}{" "}
                      {new Date(ownRow.updatedAt).toLocaleString(
                        fr ? "fr-FR" : "en-GB",
                      )}
                    </p>
                  )}
                </div>

                <div className="mt-5 space-y-5">
                  <label className="flex w-fit cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
                    <span
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${draft.isVisible ? "bg-emerald-500" : "bg-slate-300"}`}
                    >
                      <span
                        className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${draft.isVisible ? "translate-x-5" : "translate-x-0.5"}`}
                      />
                    </span>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={!!draft.isVisible}
                      onChange={(e) =>
                        setDraftField("isVisible", e.target.checked)
                      }
                    />
                    <span className="text-sm font-semibold text-slate-700">
                      {draft.isVisible
                        ? t("Shown on the website", "Affiché sur le site")
                        : t("Hidden from the website", "Masqué du site")}
                    </span>
                  </label>

                  <div className="grid gap-5 lg:grid-cols-2">
                    {definition.fields.includes("subtitle") && (
                      <Field
                        label={
                          definition.key.startsWith("home.hero")
                            ? t("Small label", "Petite étiquette")
                            : t(
                                "Small title above / sub-heading",
                                "Sur-titre / sous-titre",
                              )
                        }
                      >
                        <input
                          className={inputClass}
                          value={draft.subtitle ?? ""}
                          onChange={(e) =>
                            setDraftField("subtitle", e.target.value)
                          }
                          maxLength={400}
                        />
                      </Field>
                    )}
                    {definition.fields.includes("title") && (
                      <Field
                        label={t("Heading", "Titre")}
                        hint={t(
                          "Put *words between stars* to show them in blue.",
                          "Mettez des *mots entre étoiles* pour les afficher en bleu.",
                        )}
                      >
                        <input
                          className={inputClass}
                          value={draft.title ?? ""}
                          onChange={(e) =>
                            setDraftField("title", e.target.value)
                          }
                          maxLength={200}
                        />
                      </Field>
                    )}
                  </div>

                  {definition.fields.includes("body") && (
                    <Field
                      label={t("Text", "Texte")}
                      hint={
                        definition.key.startsWith("legal.")
                          ? t(
                              "One paragraph per line. A line starting with ## is a heading.",
                              "Un paragraphe par ligne. Une ligne qui commence par ## est un titre.",
                            )
                          : undefined
                      }
                    >
                      <textarea
                        className={`${inputClass} min-h-28 resize-y`}
                        value={draft.body ?? ""}
                        onChange={(e) => setDraftField("body", e.target.value)}
                        maxLength={5000}
                      />
                    </Field>
                  )}

                  {definition.fields.includes("imageUrl") && (
                    <ImageField
                      label={t("Image", "Image")}
                      value={draft.imageUrl}
                      onChange={(url) => setDraftField("imageUrl", url)}
                      hint={t(
                        "Large photos: 1600 px wide or more. JPG or WEBP, 5 MB max.",
                        "Grandes photos : 1600 px de large ou plus. JPG ou WEBP, 5 Mo max.",
                      )}
                    />
                  )}

                  {(definition.fields.includes("buttonText") ||
                    definition.fields.includes("buttonUrl")) && (
                    <div className="grid gap-5 lg:grid-cols-2">
                      {definition.fields.includes("buttonText") && (
                        <Field label={t("Button text", "Texte du bouton")}>
                          <input
                            className={inputClass}
                            value={draft.buttonText ?? ""}
                            onChange={(e) =>
                              setDraftField("buttonText", e.target.value)
                            }
                            maxLength={60}
                          />
                        </Field>
                      )}
                      {definition.fields.includes("buttonUrl") && (
                        <Field
                          label={t("Button link", "Lien du bouton")}
                          hint={t(
                            "A page like /contact#quote or a full https:// link.",
                            "Une page comme /contact#quote ou un lien https:// complet.",
                          )}
                        >
                          <input
                            className={inputClass}
                            value={draft.buttonUrl ?? ""}
                            onChange={(e) =>
                              setDraftField("buttonUrl", e.target.value)
                            }
                            maxLength={500}
                          />
                        </Field>
                      )}
                    </div>
                  )}

                  {definition.fields.includes("items") && (
                    <div>
                      <p className="mb-2 text-sm font-semibold text-slate-700">
                        {t("List", "Liste")} ·{" "}
                        {itemOf(definition.itemLabel) ?? t("Items", "Éléments")}
                      </p>
                      <ItemsEditor
                        items={draft.items ?? []}
                        onChange={(items) => setDraftField("items", items)}
                        fields={definition.itemFields ?? ["title"]}
                        itemLabel={
                          itemOf(definition.itemLabel) ?? t("Item", "Élément")
                        }
                        maxItems={definition.maxItems}
                        icons={
                          data.icons?.length ? data.icons : WEBSITE_ICON_NAMES
                        }
                      />
                    </div>
                  )}
                </div>

                <div className="sticky bottom-0 -mx-5 mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:-mx-7 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                  <button
                    type="button"
                    className={`${secondaryButton} hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600`}
                    disabled={saving || !ownRow}
                    onClick={() => setConfirmReset(true)}
                  >
                    <RotateCcw size={16} />
                    {locale === MAIN_LOCALE
                      ? t("Back to original", "Rétablir l'original")
                      : t("Remove translation", "Supprimer la traduction")}
                  </button>

                  <div className="flex items-center gap-3">
                    {dirty && (
                      <span className="text-xs font-semibold text-amber-600">
                        {t("Unsaved changes", "Modifications non enregistrées")}
                      </span>
                    )}
                    <button
                      type="button"
                      className={buttonClass}
                      disabled={saving}
                      onClick={() => void saveSection()}
                    >
                      {saving ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Save size={16} />
                      )}
                      {t("Save", "Enregistrer")} ({locale})
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}

        {/* ---------------- BRAND & CONTACT ---------------- */}
        {tab === "brand" && (
          <div className="grid gap-6 xl:grid-cols-2">
            <section className={cardClass}>
              <h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-slate-800">
                <Palette size={18} className="text-[#e5007d]" />
                {t("Brand", "Marque")}
              </h2>

              <div className="space-y-5">
                <Field label={`${t("Company name", "Nom de l'entreprise")} *`}>
                  <input
                    className={inputClass}
                    value={settings.companyName ?? ""}
                    onChange={(e) => setField("companyName", e.target.value)}
                    maxLength={120}
                  />
                </Field>

                <ImageField
                  label={t("Logo (on white)", "Logo (sur fond blanc)")}
                  value={settings.logoUrl}
                  onChange={(url) => setField("logoUrl", url)}
                  hint={t(
                    "PNG with a transparent background. Empty = the drawn KIPE O-TIME logo.",
                    "PNG à fond transparent. Vide = logo KIPE O-TIME dessiné.",
                  )}
                />
                <ImageField
                  label={t(
                    "Logo for blue backgrounds",
                    "Logo pour fonds bleus",
                  )}
                  value={settings.logoDarkUrl}
                  onChange={(url) => setField("logoDarkUrl", url)}
                  hint={t(
                    "Used in the footer. Empty = the logo above on a white tile.",
                    "Utilisé dans le pied de page.",
                  )}
                />
                <ImageField
                  label={t("Browser tab icon", "Icône d'onglet")}
                  value={settings.faviconUrl}
                  onChange={(url) => setField("faviconUrl", url)}
                  hint={t(
                    "Square PNG or ICO, 64×64 or more.",
                    "PNG ou ICO carré, 64×64 ou plus.",
                  )}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  {(["primaryColor", "secondaryColor"] as const).map((key) => (
                    <Field
                      key={key}
                      label={
                        key === "primaryColor"
                          ? t("Main color", "Couleur principale")
                          : t("Second color", "Couleur secondaire")
                      }
                    >
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          type="color"
                          className="h-[42px] w-14 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                          value={
                            settings[key] ||
                            (key === "primaryColor" ? "#e5007d" : "#0a1a44")
                          }
                          onChange={(e) => setField(key, e.target.value)}
                        />
                        <input
                          className={`${inputClass} mt-0`}
                          value={settings[key] ?? ""}
                          onChange={(e) => setField(key, e.target.value)}
                          placeholder={
                            key === "primaryColor" ? "#e5007d" : "#0a1a44"
                          }
                        />
                      </div>
                    </Field>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
                <button
                  type="button"
                  className={buttonClass}
                  disabled={saving}
                  onClick={() =>
                    void saveSettings([
                      "companyName",
                      "logoUrl",
                      "logoDarkUrl",
                      "faviconUrl",
                      "primaryColor",
                      "secondaryColor",
                    ])
                  }
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  {t("Save brand", "Enregistrer la marque")}
                </button>
              </div>
            </section>

            <section className={cardClass}>
              <h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-slate-800">
                <Phone size={18} className="text-[#e5007d]" />
                {t("Contact", "Contact")}
              </h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label={t("Main phone", "Téléphone principal")}>
                  <input
                    className={inputClass}
                    value={settings.phone ?? ""}
                    onChange={(e) => setField("phone", e.target.value)}
                    placeholder="+224 615 22 44 61"
                  />
                </Field>
                <Field
                  label={t(
                    "Second phone / WhatsApp",
                    "2e téléphone / WhatsApp",
                  )}
                  hint={t(
                    "Also used for the WhatsApp button.",
                    "Sert aussi au bouton WhatsApp.",
                  )}
                >
                  <input
                    className={inputClass}
                    value={settings.whatsapp ?? ""}
                    onChange={(e) => setField("whatsapp", e.target.value)}
                    placeholder="+224 6XX XX XX XX"
                  />
                </Field>
                <Field
                  label={t("Email", "E-mail")}
                  hint={t(
                    "Quote requests are also emailed here.",
                    "Les demandes de cotation sont aussi envoyées ici.",
                  )}
                >
                  <input
                    className={inputClass}
                    type="email"
                    value={settings.email ?? ""}
                    onChange={(e) => setField("email", e.target.value)}
                  />
                </Field>
                <Field label={t("Opening hours", "Horaires")}>
                  <input
                    className={inputClass}
                    value={settings.businessHours ?? ""}
                    onChange={(e) => setField("businessHours", e.target.value)}
                    placeholder="Lun - Sam : 9:00 - 17:00"
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Field label={t("Address", "Adresse")}>
                    <input
                      className={inputClass}
                      value={settings.address ?? ""}
                      onChange={(e) => setField("address", e.target.value)}
                    />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field
                    label={t(
                      "Google Maps (embed link)",
                      "Google Maps (lien d'intégration)",
                    )}
                    hint={t(
                      "Google Maps → Share → Embed a map → copy the src link. Empty = map from the address.",
                      "Google Maps → Partager → Intégrer une carte → copiez le lien src. Vide = carte de l'adresse.",
                    )}
                  >
                    <input
                      className={inputClass}
                      value={settings.mapEmbedUrl ?? ""}
                      onChange={(e) => setField("mapEmbedUrl", e.target.value)}
                      placeholder="https://www.google.com/maps/embed?pb=..."
                    />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label={t("Website address", "Adresse du site")}>
                    <input
                      className={inputClass}
                      value={settings.website ?? ""}
                      onChange={(e) => setField("website", e.target.value)}
                      placeholder="https://www.kipe-otime.com"
                    />
                  </Field>
                </div>
              </div>

              <h3 className="mb-4 mt-7 flex items-center gap-2 text-sm font-bold text-slate-700">
                <Share2 size={16} className="text-[#e5007d]" />
                {t("Social media", "Réseaux sociaux")}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {SOCIALS.map((social) => (
                  <Field key={social.key} label={social.label}>
                    <input
                      className={inputClass}
                      value={settings.socialLinks?.[social.key] ?? ""}
                      onChange={(e) => setSocial(social.key, e.target.value)}
                      placeholder="https://"
                    />
                  </Field>
                ))}
              </div>

              <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
                <button
                  type="button"
                  className={buttonClass}
                  disabled={saving}
                  onClick={() =>
                    void saveSettings([
                      "phone",
                      "whatsapp",
                      "email",
                      "businessHours",
                      "address",
                      "mapEmbedUrl",
                      "website",
                      "socialLinks",
                    ])
                  }
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  {t("Save contact", "Enregistrer le contact")}
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ---------------- SEO ---------------- */}
        {tab === "seo" && (
          <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
            <section className={cardClass}>
              <h2 className="mb-5 flex items-center gap-2 text-lg font-bold text-slate-800">
                <Search size={18} className="text-[#e5007d]" />
                {t(
                  "Search engines & sharing",
                  "Moteurs de recherche & partage",
                )}
              </h2>

              <div className="space-y-5">
                <Field
                  label={t("Page title", "Titre de la page")}
                  hint={`${(settings.metaTitle ?? "").length}/70 · ${t("Shown as the blue link on Google.", "Affiché comme lien bleu sur Google.")}`}
                >
                  <input
                    className={inputClass}
                    value={settings.metaTitle ?? ""}
                    onChange={(e) => setField("metaTitle", e.target.value)}
                    maxLength={70}
                  />
                </Field>
                <Field
                  label={t("Description", "Description")}
                  hint={`${(settings.metaDescription ?? "").length}/160`}
                >
                  <textarea
                    className={`${inputClass} min-h-24 resize-y`}
                    value={settings.metaDescription ?? ""}
                    onChange={(e) =>
                      setField("metaDescription", e.target.value)
                    }
                    maxLength={160}
                  />
                </Field>
                <Field
                  label={t("Keywords", "Mots-clés")}
                  hint={t("Separated by commas.", "Séparés par des virgules.")}
                >
                  <input
                    className={inputClass}
                    value={settings.metaKeywords ?? ""}
                    onChange={(e) => setField("metaKeywords", e.target.value)}
                    maxLength={300}
                  />
                </Field>
                <ImageField
                  label={t(
                    "Image when shared (WhatsApp, Facebook...)",
                    "Image de partage (WhatsApp, Facebook...)",
                  )}
                  value={settings.ogImageUrl}
                  onChange={(url) => setField("ogImageUrl", url)}
                  hint="1200 × 630 px"
                />
                <Field label="Google Analytics" hint="G-XXXXXXXXXX">
                  <input
                    className={inputClass}
                    value={settings.googleAnalyticsId ?? ""}
                    onChange={(e) =>
                      setField(
                        "googleAnalyticsId",
                        e.target.value.toUpperCase(),
                      )
                    }
                  />
                </Field>
              </div>

              <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
                <button
                  type="button"
                  className={buttonClass}
                  disabled={saving}
                  onClick={() =>
                    void saveSettings([
                      "metaTitle",
                      "metaDescription",
                      "metaKeywords",
                      "ogImageUrl",
                      "googleAnalyticsId",
                    ])
                  }
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  {t("Save SEO", "Enregistrer le SEO")}
                </button>
              </div>
            </section>

            <aside className={`${cardClass} h-fit`}>
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                {t("Google preview", "Aperçu Google")}
              </p>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs text-emerald-700">
                  {settings.website || siteUrl()}
                </p>
                <p className="mt-1 truncate text-lg text-[#1a0dab]">
                  {settings.metaTitle ||
                    settings.companyName ||
                    t("Your page title", "Titre de votre page")}
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                  {settings.metaDescription ||
                    t(
                      "Your description shows here.",
                      "Votre description s'affiche ici.",
                    )}
                </p>
              </div>

              <p className="mb-3 mt-6 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                {t("Shared link preview", "Aperçu du lien partagé")}
              </p>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <div className="flex h-36 items-center justify-center bg-gradient-to-br from-[#e5007d] to-[#ff3d9e] text-white">
                  {settings.ogImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={settings.ogImageUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Megaphone size={30} />
                  )}
                </div>
                <div className="bg-slate-50 p-3">
                  <p className="truncate text-sm font-bold text-slate-800">
                    {settings.metaTitle || settings.companyName}
                  </p>
                  <p className="line-clamp-2 text-xs text-slate-500">
                    {settings.metaDescription}
                  </p>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* ---------------- MEDIA ---------------- */}
        {tab === "media" && (
          <section className={cardClass}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800">
                  <ImageIcon size={18} className="text-[#e5007d]" />
                  {t("Image library", "Bibliothèque d'images")}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {t(
                    "PNG, JPG, WEBP, GIF or ICO, 5 MB max.",
                    "PNG, JPG, WEBP, GIF ou ICO, 5 Mo max.",
                  )}
                </p>
              </div>
              <button
                type="button"
                className={buttonClass}
                disabled={uploading}
                onClick={() => mediaFileRef.current?.click()}
              >
                {uploading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Upload size={16} />
                )}
                {t("Upload an image", "Envoyer une image")}
              </button>
              <input
                ref={mediaFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/x-icon"
                className="hidden"
                onChange={(e) => void uploadMedia(e.target.files?.[0])}
              />
            </div>

            {media.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center">
                <ImageIcon size={30} className="text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-600">
                  {t("No images yet", "Aucune image")}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
                {media.map((item) => (
                  <div
                    key={item.id}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    <div className="aspect-square bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.alt ?? ""}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-2">
                      <span className="truncate text-[11px] text-slate-400">
                        {Math.round(item.size / 1024)} KB
                      </span>
                      <span className="flex gap-1">
                        <button
                          type="button"
                          title={t("Copy link", "Copier le lien")}
                          onClick={() => {
                            void navigator.clipboard?.writeText(item.url);
                            toast.success(t("Link copied", "Lien copié"));
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-pink-50 hover:text-[#e5007d]"
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          type="button"
                          title={t("Delete", "Supprimer")}
                          onClick={() => setDeleteMedia(item)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {confirmReset && definition && (
        <ConfirmDialog
          title={
            locale === MAIN_LOCALE
              ? t("Back to the original text?", "Rétablir le texte d'origine ?")
              : t(
                  "Remove the English version?",
                  "Supprimer la version anglaise ?",
                )
          }
          message={
            locale === MAIN_LOCALE
              ? t(
                  `"${labelOf(definition)}" goes back to the built-in text and photos.`,
                  `« ${labelOf(definition)} » reprend le texte et les photos d'origine.`,
                )
              : t(
                  "English visitors will see the French text of this section.",
                  "Les visiteurs anglophones verront le texte français de cette section.",
                )
          }
          confirmLabel={t("Yes, reset", "Oui, rétablir")}
          loading={saving}
          onConfirm={() => void resetSection()}
          onClose={() => setConfirmReset(false)}
        />
      )}

      {deleteMedia && (
        <ConfirmDialog
          title={t("Delete this image?", "Supprimer cette image ?")}
          message={t(
            "Sections that use it will show an empty space until you choose another image.",
            "Les sections qui l'utilisent afficheront un espace vide jusqu'au choix d'une autre image.",
          )}
          onConfirm={() => void removeMedia()}
          onClose={() => setDeleteMedia(null)}
        />
      )}
    </div>
  );
}
