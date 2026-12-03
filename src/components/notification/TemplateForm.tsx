"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  Field,
  buttonClass,
  errorMessage,
  inputClass,
  secondaryButton,
  unwrapList,
  FormShell,
  CrudFormProps,
  useFormRouter,
  formLoadingClass,
  formClass,
  formGridClass,
  formFooterClass,
} from "@/components/shared/crud-ui";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  CHANNEL_OPTIONS,
  EVENT_OPTIONS,
  MAX_BODY_LENGTH,
  Placeholder,
  TEMPLATE_BASE_PATH,
  Template,
  eventLabel,
  renderPreview,
} from "./notification.shared";
import { useLang } from "../Homepages/LanguageProvider";

type FormState = {
  event: string;
  channel: string;
  subject: string;
  body: string;
  isActive: boolean;
};

const initialForm: FormState = {
  event: "BOOKED",
  channel: "EMAIL",
  subject: "",
  body: "",
  isActive: false,
};

export default function TemplateForm({ mode, embedded = false, onSuccess }: CrudFormProps) {
  const { t } = useLang();
  const templateBasePath = useDashboardPath(TEMPLATE_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const params = useParams<{ id: string }>();
  const id = mode === "edit" ? String(params?.id ?? "") : "";

  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const [form, setForm] = useState<FormState>(initialForm);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [placeholders, setPlaceholders] = useState<Placeholder[]>([]);
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const isEmail = form.channel === "EMAIL";
  const limit = MAX_BODY_LENGTH[form.channel] ?? 5000;

  useEffect(() => {
    api
      .get("/api/v1/notification-templates/placeholders")
      .then((res) => setPlaceholders(unwrapList(res)))
      .catch(() => setPlaceholders([]));
  }, []);

  useEffect(() => {
    if (mode !== "edit" || !id) return;

    let cancelled = false;

    api
      .get(`/api/v1/notification-templates/${id}`)
      .then((res) => {
        if (cancelled) return;

        const data = res?.data?.data as Template;
        const next: FormState = {
          event: data.event,
          channel: data.channel,
          subject: data.subject ?? "",
          body: data.body,
          isActive: data.isActive,
        };

        setForm(next);
        setOriginal(next);
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(error, t("Failed to load template", "Échec du chargement du modèle")),
          );
          router.push(templateBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, id, router, t, templateBasePath]);

  // put a placeholder at the cursor of the message
  const insertToken = (token: string) => {
    const area = bodyRef.current;

    if (!area) {
      set("body", `${form.body}${token}`);
      return;
    }

    const start = area.selectionStart ?? form.body.length;
    const end = area.selectionEnd ?? form.body.length;

    set("body", `${form.body.slice(0, start)}${token}${form.body.slice(end)}`);

    setTimeout(() => {
      area.focus();
      area.setSelectionRange(start + token.length, start + token.length);
    }, 0);
  };

  const validate = () => {
    if (isEmail && !form.subject.trim())
      return t("An email template needs a subject", "Un modèle d'e-mail nécessite un objet");
    if (form.body.trim().length < 5)
      return t(
        "The message must be at least 5 characters",
        "Le message doit contenir au moins 5 caractères",
      );
    if (form.body.trim().length > limit)
      return t(
        `The message is too long for ${form.channel} (at most ${limit} characters)`,
        `Le message est trop long pour ${form.channel} (${limit} caractères maximum)`,
      );

    const allowed = placeholders.map((item) => item.name);
    const used = [...`${form.subject} ${form.body}`.matchAll(/{{\s*([A-Za-z0-9_]+)\s*}}/g)].map(
      (match) => match[1],
    );
    const unknown = [
      ...new Set(used.filter((name) => allowed.length > 0 && !allowed.includes(name))),
    ];

    if (unknown.length > 0)
      return t(
        `Unknown placeholders: ${unknown.map((name) => `{{${name}}}`).join(", ")}`,
        `Variables inconnues : ${unknown.map((name) => `{{${name}}}`).join(", ")}`,
      );

    return "";
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const problem = validate();
    if (problem) {
      toast.error(problem);
      return;
    }

    setSaving(true);

    try {
      if (mode === "create") {
        const payload: Record<string, unknown> = {
          event: form.event,
          channel: form.channel,
          body: form.body.trim(),
          isActive: form.isActive,
        };

        if (isEmail) payload.subject = form.subject.trim();

        await api.post("/api/v1/notification-templates", payload);
        toast.success(t("Template created", "Modèle créé"));
      } else {
        if (!original) return;

        const payload: Record<string, unknown> = {};

        if (isEmail && form.subject.trim() !== original.subject)
          payload.subject = form.subject.trim();
        if (form.body.trim() !== original.body) payload.body = form.body.trim();
        if (form.isActive !== original.isActive) payload.isActive = form.isActive;

        if (Object.keys(payload).length === 0) {
          toast(t("No changes to save", "Aucune modification à enregistrer"));
          setSaving(false);
          return;
        }

        await api.patch(`/api/v1/notification-templates/${id}`, payload);
        toast.success(t("Template updated", "Modèle mis à jour"));
      }

      router.push(templateBasePath);
    } catch (error: any) {
      console.error("SAVE TEMPLATE ERROR:", error);
      toast.error(
        errorMessage(error, t("Failed to save template", "Échec de l'enregistrement du modèle")),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormShell
      embedded={embedded}
      mode={mode}
      eyebrow={t("Notifications", "Notifications")}
      title={
        mode === "create"
          ? t("New Template", "Nouveau modèle")
          : t("Edit Template", "Modifier le modèle")
      }
      subtitle={
        mode === "create"
          ? t("One template per event and channel.", "Un modèle par événement et par canal.")
          : t(
              "The event and channel of a template cannot change. Delete it and create another one for that.",
              "L'événement et le canal d'un modèle ne peuvent pas changer. Supprimez-le et créez-en un autre.",
            )
      }
      actions={
        <Link href={templateBasePath} className={secondaryButton}>
          <ArrowLeft size={16} />
          {t("Back to list", "Retour à la liste")}
        </Link>
      }
    >
      {loading ? (
        <div className={formLoadingClass}>{t("Loading...", "Chargement...")}</div>
      ) : (
        <form onSubmit={submit} className={formClass}>
          <div className={formGridClass}>
            <Field label={t("Event *", "Événement *")}>
              <select
                className={inputClass}
                disabled={mode === "edit"}
                value={form.event}
                onChange={(e) => set("event", e.target.value)}
              >
                {EVENT_OPTIONS.map((event) => (
                  <option key={event} value={event}>
                    {eventLabel(event)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t("Channel *", "Canal *")}>
              <select
                className={inputClass}
                disabled={mode === "edit"}
                value={form.channel}
                onChange={(e) => set("channel", e.target.value)}
              >
                {CHANNEL_OPTIONS.map((channel) => (
                  <option key={channel} value={channel}>
                    {channel}
                  </option>
                ))}
              </select>
            </Field>

            {isEmail && (
              <div className="sm:col-span-2">
                <Field label={t("Subject *", "Objet *")}>
                  <input
                    className={inputClass}
                    maxLength={150}
                    value={form.subject}
                    placeholder={t(
                      "e.g. Shipment {{trackingNumber}} booked",
                      "ex. Expédition {{trackingNumber}} réservée",
                    )}
                    onChange={(e) => set("subject", e.target.value)}
                  />
                </Field>
              </div>
            )}

            <div className="sm:col-span-2">
              <Field
                label={t("Message *", "Message *")}
                hint={t(
                  `${form.body.length} / ${limit} characters`,
                  `${form.body.length} / ${limit} caractères`,
                )}
              >
                <textarea
                  ref={bodyRef}
                  className={inputClass}
                  rows={6}
                  value={form.body}
                  onChange={(e) => set("body", e.target.value)}
                />
              </Field>

              {placeholders.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {placeholders.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      title={t(`Example: ${item.example}`, `Exemple : ${item.example}`)}
                      onClick={() => insertToken(item.token)}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
                    >
                      {item.token}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300"
                checked={form.isActive}
                onChange={(e) => set("isActive", e.target.checked)}
              />
              {t(
                "Active (only active templates are sent)",
                "Actif (seuls les modèles actifs sont envoyés)",
              )}
            </label>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:col-span-2">
              <p className="mb-2 text-xs font-semibold uppercase text-slate-400">
                {t("Preview with sample data", "Aperçu avec des données d'exemple")}
              </p>
              {isEmail && form.subject && (
                <p className="mb-1 font-semibold text-slate-900">
                  {renderPreview(form.subject, placeholders)}
                </p>
              )}
              <p className="whitespace-pre-wrap text-slate-700">
                {form.body
                  ? renderPreview(form.body, placeholders)
                  : t("Your message appears here.", "Votre message apparaît ici.")}
              </p>
            </div>
          </div>

          <div className={formFooterClass}>
            {!embedded && (
              <Link href={templateBasePath} className={secondaryButton}>
                {t("Cancel", "Annuler")}
              </Link>
            )}
            <button type="submit" disabled={saving} className={buttonClass}>
              {saving
                ? t("Saving...", "Enregistrement...")
                : mode === "create"
                  ? t("Create Template", "Créer le modèle")
                  : t("Save Changes", "Enregistrer les modifications")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
