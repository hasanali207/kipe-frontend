"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  useConfirm,
  ActiveBadge,
  ConfirmDialog,
  Field,
  Modal,
  PageHeader,
  buttonClass,
  cardClass,
  errorMessage,
  inputClass,
  secondaryButton,
  smallButton,
  unwrapList,
  useDebounce,
  usePaged,
  Pagination,
} from "@/components/shared/crud-ui";
import ShipmentPicker from "@/components/package/ShipmentPicker";
import { ShipmentRef } from "@/components/package/package.shared";
import { Mail, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CHANNEL_OPTIONS,
  ChannelBadge,
  EVENT_OPTIONS,
  TEMPLATE_BASE_PATH,
  Template,
  eventLabel,
} from "./notification.shared";
import { useLang } from "../Homepages/LanguageProvider";
import TemplateForm from "./TemplateForm";

type Preview = { subject: string | null; body: string; usedShipment: string | null };

export default function TemplateList() {
  const { t } = useLang();
  const [formKey, setFormKey] = useState(0);
  const templateBasePath = useDashboardPath(TEMPLATE_BASE_PATH);
  const { confirm, confirmDialog } = useConfirm();

  const [templates, setTemplates] = useState<Template[]>([]);
  const paged = usePaged(templates);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [eventFilter, setEventFilter] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [processingId, setProcessingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Template | null>(null);

  // Preview
  const [previewTarget, setPreviewTarget] = useState<Template | null>(null);
  const [previewShipment, setPreviewShipment] = useState<ShipmentRef | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);

  // Test message
  const [testTarget, setTestTarget] = useState<Template | null>(null);
  const [testRecipient, setTestRecipient] = useState("");
  const [testing, setTesting] = useState(false);

  const loadTemplates = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/notification-templates", {
        params: {
          searchTerm: debouncedSearch || undefined,
          event: eventFilter || undefined,
          channel: channelFilter || undefined,
          isActive: statusFilter || undefined,
        },
      });

      setTemplates(unwrapList(res));
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to load templates", "Échec du chargement des modèles")),
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, eventFilter, channelFilter, statusFilter, t]);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  // preview is generated again whenever the template or the shipment changes
  useEffect(() => {
    if (!previewTarget) return;

    let cancelled = false;
    setPreview(null);

    api
      .post(`/api/v1/notification-templates/${previewTarget.id}/preview`, {
        shipmentId: previewShipment?.id,
      })
      .then((res) => {
        if (!cancelled) setPreview(res?.data?.data as Preview);
      })
      .catch((error: any) => {
        if (!cancelled)
          toast.error(
            errorMessage(
              error,
              t("Failed to build the preview", "Échec de la génération de l'aperçu"),
            ),
          );
      });

    return () => {
      cancelled = true;
    };
  }, [previewTarget, previewShipment, t]);

  const toggleActive = async (template: Template) => {
    const next = !template.isActive;

    if (
      !(await confirm(
        t(
          `${next ? "Activate" : "Deactivate"} the ${eventLabel(template.event)} ${template.channel} template?`,
          `${next ? "Activer" : "Désactiver"} le modèle ${eventLabel(template.event)} ${template.channel} ?`,
        ),
      ))
    ) {
      return;
    }

    setProcessingId(template.id);

    try {
      await api.patch(`/api/v1/notification-templates/${template.id}`, { isActive: next });
      toast.success(
        next
          ? t("Template activated", "Modèle activé")
          : t("Template deactivated", "Modèle désactivé"),
      );
      await loadTemplates();
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to update template", "Échec de la mise à jour du modèle")),
      );
    } finally {
      setProcessingId("");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setProcessingId(deleteTarget.id);

    try {
      await api.delete(`/api/v1/notification-templates/${deleteTarget.id}`);
      toast.success(t("Template deleted", "Modèle supprimé"));
      setDeleteTarget(null);
      await loadTemplates();
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to delete template", "Échec de la suppression du modèle")),
      );
      setDeleteTarget(null);
    } finally {
      setProcessingId("");
    }
  };

  const sendTest = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!testTarget) return;

    if (testRecipient.trim().length < 5) {
      toast.error(
        t(
          "Enter an email address or phone number",
          "Saisissez une adresse e-mail ou un numéro de téléphone",
        ),
      );
      return;
    }

    setTesting(true);

    try {
      const res = await api.post(`/api/v1/notification-templates/${testTarget.id}/test`, {
        recipient: testRecipient.trim(),
      });

      const log = res?.data?.data;

      if (log?.status === "SENT") {
        toast.success(t("Test message sent", "Message de test envoyé"));
      } else {
        toast.error(log?.error || t("The test message failed", "Le message de test a échoué"));
      }

      setTestTarget(null);
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to send the test message", "Échec de l'envoi du message de test"),
        ),
      );
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          stat={{ label: t("Total", "Total"), value: templates.length.toLocaleString() }}
          icon={<Mail size={15} />}
          eyebrow={t("Notifications", "Notifications")}
          title={t("Notification Templates", "Modèles de notification")}
          subtitle={t(
            "The messages customers get by email, SMS or WhatsApp. A template only sends when it is active and the channel's provider is configured on the server.",
            "Les messages que les clients reçoivent par e-mail, SMS ou WhatsApp. Un modèle n'est envoyé que s'il est actif et si le fournisseur du canal est configuré sur le serveur.",
          )}
          actions={
            <>
              <button
                type="button"
                onClick={() => void loadTemplates()}
                disabled={loading}
                className={secondaryButton}
              >
                <RefreshCw size={16} />
                {loading ? t("Refreshing...", "Actualisation...") : t("Refresh", "Actualiser")}
              </button>
            </>
          }
        />

        {/* Create form on top, list below */}
        <TemplateForm
          key={formKey}
          mode="create"
          embedded
          onSuccess={() => {
            setFormKey((prev) => prev + 1);
            void loadTemplates();
          }}
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                {t("All Templates", "Tous les modèles")}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {templates.length.toLocaleString()} {t("templates", "modèles")}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                className={`${inputClass} mt-0`}
                placeholder={t("Search subject or message...", "Rechercher objet ou message...")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <select
                className={`${inputClass} mt-0`}
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
              >
                <option value="">{t("All events", "Tous les événements")}</option>
                {EVENT_OPTIONS.map((event) => (
                  <option key={event} value={event}>
                    {eventLabel(event)}
                  </option>
                ))}
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
              >
                <option value="">{t("All channels", "Tous les canaux")}</option>
                {CHANNEL_OPTIONS.map((channel) => (
                  <option key={channel} value={channel}>
                    {channel}
                  </option>
                ))}
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">{t("All statuses", "Tous les statuts")}</option>
                <option value="true">{t("Active", "Actif")}</option>
                <option value="false">{t("Inactive", "Inactif")}</option>
              </select>
            </div>
          </div>

          <div
            className={`overflow-x-auto rounded-xl border border-slate-200 transition-opacity ${loading ? "opacity-50" : ""}`}
          >
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Event", "Événement")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Channel", "Canal")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Subject", "Objet")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Message", "Message")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Status", "Statut")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Actions", "Actions")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {paged.rows.map((template) => (
                  <tr key={template.id} className="hover:bg-slate-50">
                    <td className="px-4 py-4 font-medium text-slate-800">
                      {eventLabel(template.event)}
                    </td>
                    <td className="px-4 py-4">
                      <ChannelBadge value={template.channel} />
                    </td>
                    <td className="max-w-[200px] px-4 py-4 text-slate-700">
                      {template.subject || "—"}
                    </td>
                    <td className="max-w-[320px] px-4 py-4 text-slate-600">
                      <p className="line-clamp-2">{template.body}</p>
                    </td>
                    <td className="px-4 py-4">
                      <ActiveBadge active={template.isActive} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewShipment(null);
                            setPreviewTarget(template);
                          }}
                          className={`${smallButton} bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-blue-50 hover:text-blue-700 hover:ring-blue-200`}
                        >
                          {t("Preview", "Aperçu")}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setTestRecipient("");
                            setTestTarget(template);
                          }}
                          className={`${smallButton} bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-blue-50 hover:text-blue-700 hover:ring-blue-200`}
                        >
                          {t("Test", "Tester")}
                        </button>

                        <Link
                          href={`${templateBasePath}/${template.id}/edit`}
                          className={`${smallButton} bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 hover:bg-blue-600 hover:text-white hover:ring-blue-600`}
                        >
                          {t("Edit", "Modifier")}
                        </Link>

                        <button
                          type="button"
                          disabled={processingId === template.id}
                          onClick={() => void toggleActive(template)}
                          className={`${smallButton} ${
                            template.isActive
                              ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100 hover:bg-amber-500 hover:text-white hover:ring-amber-500"
                              : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100 hover:bg-emerald-500 hover:text-white hover:ring-emerald-500"
                          }`}
                        >
                          {template.isActive
                            ? t("Deactivate", "Désactiver")
                            : t("Activate", "Activer")}
                        </button>

                        <button
                          type="button"
                          disabled={processingId === template.id}
                          onClick={() => setDeleteTarget(template)}
                          className={`${smallButton} bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100 hover:bg-rose-600 hover:text-white hover:ring-rose-600`}
                        >
                          {t("Delete", "Supprimer")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && templates.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      {t("No templates found.", "Aucun modèle trouvé.")}
                    </td>
                  </tr>
                )}

                {loading && templates.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      {t("Loading templates...", "Chargement des modèles...")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            meta={paged.meta}
            disabled={loading}
            onPageChange={paged.setPage}
            onLimitChange={paged.setLimit}
          />
        </div>
      </div>

      {/* Preview */}
      {previewTarget && (
        <Modal
          title={t(
            `Preview - ${eventLabel(previewTarget.event)} ${previewTarget.channel}`,
            `Aperçu - ${eventLabel(previewTarget.event)} ${previewTarget.channel}`,
          )}
          onClose={() => setPreviewTarget(null)}
        >
          <div className="space-y-4">
            <ShipmentPicker
              label={t(
                "Use a real shipment (optional)",
                "Utiliser une expédition réelle (facultatif)",
              )}
              mode="any"
              value={previewShipment}
              onChange={setPreviewShipment}
            />

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              {!preview ? (
                <p className="text-slate-500">
                  {t("Building the preview...", "Génération de l'aperçu...")}
                </p>
              ) : (
                <>
                  <p className="mb-2 text-xs text-slate-400">
                    {preview.usedShipment
                      ? t(`Shipment ${preview.usedShipment}`, `Expédition ${preview.usedShipment}`)
                      : t("Sample data", "Données d'exemple")}
                  </p>
                  {preview.subject && (
                    <p className="mb-2 font-semibold text-slate-900">{preview.subject}</p>
                  )}
                  <p className="whitespace-pre-wrap text-slate-700">{preview.body}</p>
                </>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setPreviewTarget(null)}
              >
                {t("Close", "Fermer")}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Test message */}
      {testTarget && (
        <Modal
          title={t(
            `Send test - ${eventLabel(testTarget.event)} ${testTarget.channel}`,
            `Envoi de test - ${eventLabel(testTarget.event)} ${testTarget.channel}`,
          )}
          onClose={() => setTestTarget(null)}
        >
          <form onSubmit={sendTest} className="space-y-4">
            <p className="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">
              {t(
                "Sends one real message with sample data to the address below and writes it to the notification log. It fails with a clear message until the",
                "Envoie un message réel avec des données d'exemple à l'adresse ci-dessous et l'inscrit au journal des notifications. Il échoue avec un message clair tant que le fournisseur",
              )}{" "}
              {testTarget.channel}{" "}
              {t("provider is configured on the server.", "n'est pas configuré sur le serveur.")}
            </p>

            <Field
              label={
                testTarget.channel === "EMAIL"
                  ? t("Email address *", "Adresse e-mail *")
                  : t("Phone number *", "Numéro de téléphone *")
              }
              hint={
                testTarget.channel === "EMAIL"
                  ? undefined
                  : t(
                      "With the country code, e.g. +8801700000000",
                      "Avec l'indicatif du pays, ex. +8801700000000",
                    )
              }
            >
              <input
                className={inputClass}
                required
                value={testRecipient}
                placeholder={testTarget.channel === "EMAIL" ? "you@example.com" : "+8801700000000"}
                onChange={(e) => setTestRecipient(e.target.value)}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className={secondaryButton} onClick={() => setTestTarget(null)}>
                {t("Back", "Retour")}
              </button>
              <button type="submit" className={buttonClass} disabled={testing}>
                {testing ? t("Sending...", "Envoi...") : t("Send Test", "Envoyer le test")}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={t("Delete template", "Supprimer le modèle")}
          message={t(
            `Delete the ${eventLabel(deleteTarget.event)} ${deleteTarget.channel} template? This cannot be undone and it is not created again automatically.`,
            `Supprimer le modèle ${eventLabel(deleteTarget.event)} ${deleteTarget.channel} ? Cette action est irréversible et il ne sera pas recréé automatiquement.`,
          )}
          loading={processingId === deleteTarget.id}
          onConfirm={() => void confirmDelete()}
          onClose={() => setDeleteTarget(null)}
        />
      )}
      {confirmDialog}
    </div>
  );
}
