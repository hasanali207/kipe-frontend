"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  Field,
  buttonClass,
  errorMessage,
  inputClass,
  secondaryButton,
  FormShell,
  CrudFormProps,
  useFormRouter,
  formLoadingClass,
  formClass,
  formGridClass,
  formFooterClass,
} from "@/components/shared/crud-ui";
import ShipmentPicker from "@/components/package/ShipmentPicker";
import { ShipmentRef } from "@/components/package/package.shared";
import { ShipmentStatusBadge, formatDateTime } from "@/components/shipment/shipment.shared";
import useBranchOptions from "@/components/warehouse-location/useBranchOptions";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { TRACKING_EVENT_BASE_PATH, TrackingEvent, toIsoFromLocal } from "./tracking-event.shared";
import { useLang } from "../Homepages/LanguageProvider";

type FormState = {
  branchId: string;
  location: string;
  publicNote: string;
  notes: string;
  isPublic: boolean;
  eventTime: string;
};

const initialForm: FormState = {
  branchId: "",
  location: "",
  publicNote: "",
  notes: "",
  isPublic: false,
  eventTime: "",
};

// Create = a note-only event (status does not change). Edit = correct wording / visibility.
export default function TrackingEventForm({ mode, embedded = false, onSuccess }: CrudFormProps) {
  const { t } = useLang();
  const trackingEventBasePath = useDashboardPath(TRACKING_EVENT_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = mode === "edit" ? String(params?.id ?? "") : "";
  const presetShipmentId = mode === "create" ? searchParams.get("shipmentId") : null;

  const { branches } = useBranchOptions(true);

  const [form, setForm] = useState<FormState>(initialForm);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [shipment, setShipment] = useState<ShipmentRef | null>(null);
  const [event, setEvent] = useState<TrackingEvent | null>(null);
  const [loading, setLoading] = useState(mode === "edit" || Boolean(presetShipmentId));
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const listHref = shipment
    ? `${trackingEventBasePath}?shipmentId=${shipment.id}`
    : trackingEventBasePath;

  // prefill the shipment when opened from a shipment
  useEffect(() => {
    if (!presetShipmentId) return;

    let cancelled = false;

    api
      .get(`/api/v1/shipments/${presetShipmentId}`)
      .then((res) => {
        if (!cancelled) setShipment(res?.data?.data as ShipmentRef);
      })
      .catch(() => {
        if (!cancelled)
          toast.error(t("Failed to load the shipment", "Échec du chargement de l'expédition"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [presetShipmentId, t]);

  // load the event for edit
  useEffect(() => {
    if (mode !== "edit" || !id) return;

    let cancelled = false;

    api
      .get(`/api/v1/shipment-events/${id}`)
      .then((res) => {
        if (cancelled) return;

        const data = res?.data?.data as TrackingEvent;
        const next: FormState = {
          branchId: data.branch?.id ?? "",
          location: data.location ?? "",
          publicNote: data.publicNote ?? "",
          notes: data.notes ?? "",
          isPublic: data.isPublic,
          eventTime: "",
        };

        setEvent(data);
        setForm(next);
        setOriginal(next);
        if (data.shipment) setShipment(data.shipment as ShipmentRef);
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(error, t("Failed to load event", "Échec du chargement de l'événement")),
          );
          router.push(trackingEventBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, id, router, t, trackingEventBasePath]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSaving(true);

    try {
      if (mode === "create") {
        if (!shipment) {
          toast.error(t("Select the shipment", "Sélectionnez l'expédition"));
          setSaving(false);
          return;
        }

        if (!form.location.trim() && !form.publicNote.trim() && !form.notes.trim()) {
          toast.error(
            t(
              "Add a note, a public note or a location",
              "Ajoutez une note, une note publique ou un lieu",
            ),
          );
          setSaving(false);
          return;
        }

        const payload: Record<string, unknown> = {
          shipmentId: shipment.id,
          isPublic: form.isPublic,
        };

        if (form.branchId) payload.branchId = form.branchId;
        if (form.location.trim()) payload.location = form.location.trim();
        if (form.publicNote.trim()) payload.publicNote = form.publicNote.trim();
        if (form.notes.trim()) payload.notes = form.notes.trim();
        if (form.eventTime) payload.eventTime = toIsoFromLocal(form.eventTime);

        await api.post("/api/v1/shipment-events", payload);
        toast.success(t("Tracking note added", "Note de suivi ajoutée"));
        router.push(listHref);
        return;
      }

      // ----- edit: send only what changed -----
      if (!original) return;

      const payload: Record<string, unknown> = {};

      for (const key of ["location", "publicNote", "notes"] as const) {
        if (form[key].trim() !== original[key]) payload[key] = form[key].trim();
      }
      if (form.isPublic !== original.isPublic) payload.isPublic = form.isPublic;

      if (Object.keys(payload).length === 0) {
        toast(t("No changes to save", "Aucune modification à enregistrer"));
        setSaving(false);
        return;
      }

      await api.patch(`/api/v1/shipment-events/${id}`, payload);
      toast.success(t("Tracking event updated", "Événement de suivi mis à jour"));
      router.push(listHref);
    } catch (error: any) {
      console.error("SAVE EVENT ERROR:", error);
      toast.error(
        errorMessage(
          error,
          t("Failed to save tracking event", "Échec de l'enregistrement de l'événement de suivi"),
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormShell
      embedded={embedded}
      mode={mode}
      eyebrow={t("Cargo", "Fret")}
      title={
        mode === "create"
          ? t("New Tracking Note", "Nouvelle note de suivi")
          : t("Edit Tracking Event", "Modifier l'événement de suivi")
      }
      subtitle={
        mode === "create"
          ? t(
              "Add a note to a shipment's history. The shipment status does not change. To change the status use the shipment page or the scan screen.",
              "Ajoutez une note à l'historique d'une expédition. Le statut de l'expédition ne change pas. Pour changer le statut, utilisez la page de l'expédition ou l'écran de scan.",
            )
          : t(
              "You can correct the wording and the visibility. The status, shipment and time of an event never change.",
              "Vous pouvez corriger le texte et la visibilité. Le statut, l'expédition et l'heure d'un événement ne changent jamais.",
            )
      }
      actions={
        <Link href={listHref} className={secondaryButton}>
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
            <div className="sm:col-span-2">
              {mode === "create" ? (
                <ShipmentPicker
                  label={t("Shipment *", "Expédition *")}
                  mode="any"
                  value={shipment}
                  onChange={setShipment}
                />
              ) : (
                <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                  <p className="flex flex-wrap items-center gap-2">
                    <strong className="text-slate-800">{shipment?.trackingNumber}</strong>
                    {event && <ShipmentStatusBadge value={event.status} />}
                    <span className="text-xs text-slate-400">
                      {event ? formatDateTime(event.eventTime) : ""}
                    </span>
                  </p>
                </div>
              )}
            </div>

            {mode === "create" && (
              <Field
                label={t("Branch", "Agence")}
                hint={t(
                  "Empty keeps the branch that currently holds the shipment.",
                  "Vide = conserver l'agence qui détient actuellement l'expédition.",
                )}
              >
                <select
                  className={inputClass}
                  value={form.branchId}
                  onChange={(e) => set("branchId", e.target.value)}
                >
                  <option value="">{t("Keep current", "Conserver l'actuelle")}</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} ({branch.code})
                    </option>
                  ))}
                </select>
              </Field>
            )}

            <Field label={t("Location", "Emplacement")}>
              <input
                className={inputClass}
                value={form.location}
                placeholder={t("e.g. Counter 2", "ex. Guichet 2")}
                onChange={(e) => set("location", e.target.value)}
              />
            </Field>

            {mode === "create" && (
              <Field
                label={t("Event Time", "Heure de l'événement")}
                hint={t(
                  "Empty = now. Cannot be in the future.",
                  "Vide = maintenant. Ne peut pas être dans le futur.",
                )}
              >
                <input
                  className={inputClass}
                  type="datetime-local"
                  value={form.eventTime}
                  onChange={(e) => set("eventTime", e.target.value)}
                />
              </Field>
            )}

            <div className="sm:col-span-2">
              <Field
                label={t("Public Note", "Note publique")}
                hint={t(
                  "Shown to the customer when the event is public.",
                  "Affichée au client lorsque l'événement est public.",
                )}
              >
                <input
                  className={inputClass}
                  value={form.publicNote}
                  onChange={(e) => set("publicNote", e.target.value)}
                />
              </Field>
            </div>

            <div className="sm:col-span-2">
              <Field
                label={t("Internal Note", "Note interne")}
                hint={t("Staff only.", "Personnel uniquement.")}
              >
                <textarea
                  className={inputClass}
                  rows={3}
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                />
              </Field>
            </div>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300"
                checked={form.isPublic}
                onChange={(e) => set("isPublic", e.target.checked)}
              />
              {t(
                "Show this event on the public tracking page",
                "Afficher cet événement sur la page de suivi publique",
              )}
            </label>
          </div>

          <div className={formFooterClass}>
            {!embedded && (
              <Link href={listHref} className={secondaryButton}>
                {t("Cancel", "Annuler")}
              </Link>
            )}
            <button type="submit" disabled={saving} className={buttonClass}>
              {saving
                ? t("Saving...", "Enregistrement...")
                : mode === "create"
                  ? t("Add Note", "Ajouter la note")
                  : t("Save Changes", "Enregistrer les modifications")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
