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
import { toIsoFromLocal } from "@/components/tracking-event/tracking-event.shared";
import useBranchOptions from "@/components/warehouse-location/useBranchOptions";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { TRANSFER_BASE_PATH, Transfer } from "./transfer.shared";
import { useLang } from "../Homepages/LanguageProvider";

type FormState = {
  fromBranchId: string;
  toBranchId: string;
  reference: string;
  notes: string;
  dispatchedAt: string;
};

const initialForm: FormState = {
  fromBranchId: "",
  toBranchId: "",
  reference: "",
  notes: "",
  dispatchedAt: "",
};

// Create = dispatch a shipment. Edit = correct reference / notes while on the way.
export default function TransferForm({ mode, embedded = false, onSuccess }: CrudFormProps) {
  const { t } = useLang();
  const transferBasePath = useDashboardPath(TRANSFER_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = mode === "edit" ? String(params?.id ?? "") : "";
  const presetShipmentId = mode === "create" ? searchParams.get("shipmentId") : null;

  const { branches } = useBranchOptions(true);

  const [form, setForm] = useState<FormState>(initialForm);
  const [original, setOriginal] = useState<{ reference: string; notes: string } | null>(null);
  const [shipment, setShipment] = useState<ShipmentRef | null>(null);
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [loading, setLoading] = useState(mode === "edit" || Boolean(presetShipmentId));
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  // the branch that currently holds the shipment is where it leaves from
  const fromBranchId = form.fromBranchId || shipment?.currentBranchId || "";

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

  // load the transfer for edit
  useEffect(() => {
    if (mode !== "edit" || !id) return;

    let cancelled = false;

    api
      .get(`/api/v1/transfers/${id}`)
      .then((res) => {
        if (cancelled) return;

        const data = res?.data?.data as Transfer;

        setTransfer(data);
        setForm((prev) => ({ ...prev, reference: data.reference ?? "", notes: data.notes ?? "" }));
        setOriginal({ reference: data.reference ?? "", notes: data.notes ?? "" });
      })
      .catch((error: any) => {
        if (!cancelled) {
          toast.error(
            errorMessage(error, t("Failed to load transfer", "Échec du chargement du transfert")),
          );
          router.push(transferBasePath);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, id, router, t, transferBasePath]);

  const blocked = mode === "edit" && transfer ? transfer.status !== "DISPATCHED" : false;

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

        if (!form.toBranchId) {
          toast.error(t("Select the destination branch", "Sélectionnez l'agence de destination"));
          setSaving(false);
          return;
        }

        if (fromBranchId && fromBranchId === form.toBranchId) {
          toast.error(
            t(
              "The destination must be a different branch",
              "La destination doit être une agence différente",
            ),
          );
          setSaving(false);
          return;
        }

        const payload: Record<string, unknown> = {
          shipmentId: shipment.id,
          toBranchId: form.toBranchId,
        };

        // only needed when the shipment has no current branch yet
        if (form.fromBranchId) payload.fromBranchId = form.fromBranchId;
        if (form.reference.trim()) payload.reference = form.reference.trim();
        if (form.notes.trim()) payload.notes = form.notes.trim();
        if (form.dispatchedAt) payload.dispatchedAt = toIsoFromLocal(form.dispatchedAt);

        await api.post("/api/v1/transfers", payload);
        toast.success(t("Shipment dispatched", "Expédition envoyée"));
        router.push(transferBasePath);
        return;
      }

      // ----- edit: send only what changed -----
      if (!original) return;

      const payload: Record<string, unknown> = {};

      if (form.reference.trim() !== original.reference) payload.reference = form.reference.trim();
      if (form.notes.trim() !== original.notes) payload.notes = form.notes.trim();

      if (Object.keys(payload).length === 0) {
        toast(t("No changes to save", "Aucune modification à enregistrer"));
        setSaving(false);
        return;
      }

      await api.patch(`/api/v1/transfers/${id}`, payload);
      toast.success(t("Transfer updated", "Transfert mis à jour"));
      router.push(transferBasePath);
    } catch (error: any) {
      console.error("SAVE TRANSFER ERROR:", error);
      toast.error(
        errorMessage(error, t("Failed to save transfer", "Échec de l'enregistrement du transfert")),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormShell
      embedded={embedded}
      mode={mode}
      eyebrow={t("Operations", "Opérations")}
      title={
        mode === "create"
          ? t("New Transfer", "Nouveau transfert")
          : t("Edit Transfer", "Modifier le transfert")
      }
      subtitle={
        mode === "create"
          ? t(
              "Dispatch a shipment to another branch or hub. The receiving branch confirms when it arrives.",
              "Envoyez une expédition vers une autre agence ou un centre. L'agence destinataire confirme son arrivée.",
            )
          : blocked
            ? t(
                "Only a transfer that is on the way can be edited.",
                "Seul un transfert en route peut être modifié.",
              )
            : t("Correct the reference or notes.", "Corrigez la référence ou les notes.")
      }
      actions={
        <Link href={transferBasePath} className={secondaryButton}>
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
                  mode="transfer"
                  value={shipment}
                  onChange={setShipment}
                />
              ) : (
                <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                  <strong className="text-slate-800">{transfer?.shipment?.trackingNumber}</strong>
                  {" · "}
                  {transfer?.fromBranch?.name} → {transfer?.toBranch?.name}
                </div>
              )}
            </div>

            {mode === "create" && (
              <>
                <Field
                  label={t("From Branch", "Agence d'origine")}
                  hint={
                    shipment?.currentBranch
                      ? t(
                          `The shipment is at ${shipment.currentBranch.name}.`,
                          `L'expédition se trouve à ${shipment.currentBranch.name}.`,
                        )
                      : t(
                          "Only needed when the shipment is not at a branch yet.",
                          "Nécessaire uniquement lorsque l'expédition n'est pas encore dans une agence.",
                        )
                  }
                >
                  {shipment?.currentBranchId ? (
                    <input
                      className={inputClass}
                      disabled
                      value={
                        shipment.currentBranch
                          ? `${shipment.currentBranch.name} (${shipment.currentBranch.code})`
                          : ""
                      }
                    />
                  ) : (
                    <select
                      className={inputClass}
                      value={form.fromBranchId}
                      onChange={(e) => set("fromBranchId", e.target.value)}
                    >
                      <option value="">{t("Select branch", "Sélectionner une agence")}</option>
                      {branches.map((branch) => (
                        <option key={branch.id} value={branch.id}>
                          {branch.name} ({branch.code})
                        </option>
                      ))}
                    </select>
                  )}
                </Field>

                <Field label={t("To Branch *", "Agence de destination *")}>
                  <select
                    className={inputClass}
                    required
                    value={form.toBranchId}
                    onChange={(e) => set("toBranchId", e.target.value)}
                  >
                    <option value="">{t("Select branch", "Sélectionner une agence")}</option>
                    {branches
                      .filter((branch) => branch.id !== fromBranchId)
                      .map((branch) => (
                        <option key={branch.id} value={branch.id}>
                          {branch.name} ({branch.code})
                        </option>
                      ))}
                  </select>
                </Field>
              </>
            )}

            <div className="sm:col-span-2">
              <Field
                label={t("Reference", "Référence")}
                hint={t(
                  "Vehicle, flight, vessel or manifest number.",
                  "Numéro de véhicule, de vol, de navire ou de manifeste.",
                )}
              >
                <input
                  className={inputClass}
                  disabled={blocked}
                  value={form.reference}
                  placeholder={t("e.g. TRUCK-DH-1021", "ex. TRUCK-DH-1021")}
                  onChange={(e) => set("reference", e.target.value)}
                />
              </Field>
            </div>

            {mode === "create" && (
              <div className="sm:col-span-2">
                <Field
                  label={t("Dispatch Time", "Heure d'expédition")}
                  hint={t(
                    "Empty = now. Cannot be in the future.",
                    "Vide = maintenant. Ne peut pas être dans le futur.",
                  )}
                >
                  <input
                    className={inputClass}
                    type="datetime-local"
                    value={form.dispatchedAt}
                    onChange={(e) => set("dispatchedAt", e.target.value)}
                  />
                </Field>
              </div>
            )}

            <div className="sm:col-span-2">
              <Field label={t("Notes", "Notes")}>
                <textarea
                  className={inputClass}
                  rows={3}
                  disabled={blocked}
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                />
              </Field>
            </div>
          </div>

          <div className={formFooterClass}>
            {!embedded && (
              <Link href={transferBasePath} className={secondaryButton}>
                {t("Cancel", "Annuler")}
              </Link>
            )}
            <button type="submit" disabled={saving || blocked} className={buttonClass}>
              {saving
                ? t("Saving...", "Enregistrement...")
                : mode === "create"
                  ? t("Dispatch Shipment", "Envoyer l'expédition")
                  : t("Save Changes", "Enregistrer les modifications")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
