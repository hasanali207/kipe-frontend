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
  formFooterClass,
} from "@/components/shared/crud-ui";
import ShipmentPicker from "@/components/package/ShipmentPicker";
import { ShipmentRef } from "@/components/package/package.shared";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CHANNEL_OPTIONS,
  EVENT_OPTIONS,
  NOTIFICATION_BASE_PATH,
  eventLabel,
} from "./notification.shared";
import { useLang } from "../Homepages/LanguageProvider";

// Sends the message of an event for a shipment by hand (it ignores the 24-hour repeat rule)
export default function NotificationSendForm({
  embedded = false,
  onSuccess,
}: Partial<CrudFormProps>) {
  const { t } = useLang();
  const notificationBasePath = useDashboardPath(NOTIFICATION_BASE_PATH);

  const router = useFormRouter(embedded, onSuccess);
  const searchParams = useSearchParams();
  const presetShipmentId = searchParams.get("shipmentId");

  const [shipment, setShipment] = useState<ShipmentRef | null>(null);
  const [event, setEvent] = useState("BOOKED");
  const [channels, setChannels] = useState<string[]>([]);
  const [recipients, setRecipients] = useState<string[]>([]);
  const [loading, setLoading] = useState(Boolean(presetShipmentId));
  const [sending, setSending] = useState(false);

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

  const toggle = (list: string[], setList: (value: string[]) => void, value: string) =>
    setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!shipment) {
      toast.error(t("Select the shipment", "Sélectionnez l'expédition"));
      return;
    }

    setSending(true);

    try {
      const res = await api.post("/api/v1/notifications/send", {
        shipmentId: shipment.id,
        event,
        channels: channels.length > 0 ? channels : undefined,
        recipients: recipients.length > 0 ? recipients : undefined,
      });

      const logs: { status: string }[] = res?.data?.data?.logs ?? [];
      const skipped: unknown[] = res?.data?.data?.skipped ?? [];
      const sent = logs.filter((log) => log.status === "SENT").length;
      const failed = logs.length - sent;

      if (failed > 0) {
        toast.error(
          t(
            `${sent} sent, ${failed} failed${skipped.length ? `, ${skipped.length} skipped` : ""}. See the log for the reason.`,
            `${sent} envoyés, ${failed} en échec${skipped.length ? `, ${skipped.length} ignorés` : ""}. Consultez le journal pour le motif.`,
          ),
        );
      } else {
        toast.success(
          t(
            `${sent} sent${skipped.length ? `, ${skipped.length} skipped (no contact detail)` : ""}`,
            `${sent} envoyés${skipped.length ? `, ${skipped.length} ignorés (aucune coordonnée)` : ""}`,
          ),
        );
      }

      router.push(`${notificationBasePath}?shipmentId=${shipment.id}`);
    } catch (error: any) {
      console.error("SEND NOTIFICATION ERROR:", error);
      toast.error(
        errorMessage(
          error,
          t("Failed to send the notification", "Échec de l'envoi de la notification"),
        ),
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <FormShell
      embedded={embedded}
      mode="create"
      eyebrow={t("Notifications", "Notifications")}
      title={t("Send Notification", "Envoyer une notification")}
      subtitle={t(
        "Sends the message of an event to the customers of a shipment, using the active templates.",
        "Envoie le message d'un événement aux clients d'une expédition, à l'aide des modèles actifs.",
      )}
      actions={
        <Link href={notificationBasePath} className={secondaryButton}>
          <ArrowLeft size={16} />
          {t("Back to log", "Retour au journal")}
        </Link>
      }
    >
      {loading ? (
        <div className={formLoadingClass}>{t("Loading...", "Chargement...")}</div>
      ) : (
        <form onSubmit={submit} className={formClass}>
          <div className="grid gap-4">
            <ShipmentPicker
              label={t("Shipment *", "Expédition *")}
              mode="any"
              value={shipment}
              onChange={setShipment}
            />

            <Field label={t("Event *", "Événement *")}>
              <select
                className={inputClass}
                value={event}
                onChange={(e) => setEvent(e.target.value)}
              >
                {EVENT_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {eventLabel(item)}
                  </option>
                ))}
              </select>
            </Field>

            <div>
              <p className="text-sm font-medium text-slate-700">{t("Channels", "Canaux")}</p>
              <p className="text-xs text-slate-400">
                {t(
                  "None selected = every channel that has an active template.",
                  "Aucune sélection = tous les canaux disposant d'un modèle actif.",
                )}
              </p>
              <div className="mt-2 flex flex-wrap gap-4">
                {CHANNEL_OPTIONS.map((channel) => (
                  <label key={channel} className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300"
                      checked={channels.includes(channel)}
                      onChange={() => toggle(channels, setChannels, channel)}
                    />
                    {channel}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-slate-700">{t("Send to", "Envoyer à")}</p>
              <p className="text-xs text-slate-400">
                {t(
                  "None selected = the people who normally get this event.",
                  "Aucune sélection = les personnes qui reçoivent normalement cet événement.",
                )}
              </p>
              <div className="mt-2 flex flex-wrap gap-4">
                {["SENDER", "RECEIVER"].map((party) => (
                  <label key={party} className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300"
                      checked={recipients.includes(party)}
                      onChange={() => toggle(recipients, setRecipients, party)}
                    />
                    {party === "SENDER" ? t("Sender", "Expéditeur") : t("Receiver", "Destinataire")}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className={formFooterClass}>
            {!embedded && (
              <Link href={notificationBasePath} className={secondaryButton}>
                {t("Cancel", "Annuler")}
              </Link>
            )}
            <button type="submit" disabled={sending} className={buttonClass}>
              {sending ? t("Sending...", "Envoi...") : t("Send Now", "Envoyer maintenant")}
            </button>
          </div>
        </form>
      )}
    </FormShell>
  );
}
