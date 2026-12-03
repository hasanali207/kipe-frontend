"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  ConfirmDialog,
  Meta,
  Modal,
  PageHeader,
  Pagination,
  buttonClass,
  cardClass,
  emptyMeta,
  errorMessage,
  formatDate,
  inputClass,
  secondaryButton,
  smallButton,
  unwrapList,
  unwrapMeta,
  useDebounce,
} from "@/components/shared/crud-ui";
import ShipmentPicker from "@/components/package/ShipmentPicker";
import { ShipmentRef } from "@/components/package/package.shared";
import {
  SHIPMENT_BASE_PATH,
  moneyText,
} from "@/components/shipment/shipment.shared";
import { Receipt, RefreshCw, Wand2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CHARGE_BASE_PATH,
  CHARGE_TYPES,
  Charge,
  ChargeTypeBadge,
} from "./billing.shared";
import { useLang } from "../Homepages/LanguageProvider";
import ChargeForm from "./ChargeForm";

export default function ChargeList() {
  const { t } = useLang();
  const [formKey, setFormKey] = useState(0);
  const chargeBasePath = useDashboardPath(CHARGE_BASE_PATH);
  const shipmentBasePath = useDashboardPath(SHIPMENT_BASE_PATH);

  const searchParams = useSearchParams();
  const [shipmentFilter, setShipmentFilter] = useState(
    searchParams.get("shipmentId") ?? "",
  );

  // List (paginated)
  const [charges, setCharges] = useState<Charge[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [totalAmount, setTotalAmount] = useState<string | number>(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [typeFilter, setTypeFilter] = useState("");

  // Row actions + pricing modal
  const [processingId, setProcessingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Charge | null>(null);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [pricingShipment, setPricingShipment] = useState<ShipmentRef | null>(
    null,
  );
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [applying, setApplying] = useState(false);

  const loadCharges = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/charges", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          type: typeFilter || undefined,
          shipmentId: shipmentFilter || undefined,
        },
      });

      const nextMeta = unwrapMeta(res, page, limit);
      const list = unwrapList(res);

      if (list.length === 0 && page > 1 && nextMeta.total > 0) {
        setPage(Math.max(1, Math.ceil(nextMeta.total / limit)));
        return;
      }

      setCharges(list);
      setMeta(nextMeta);
      setTotalAmount(res?.data?.meta?.totalAmount ?? 0);
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to load charges", "Échec du chargement des frais"),
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, typeFilter, shipmentFilter, t]);

  useEffect(() => {
    void loadCharges();
  }, [loadCharges]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setProcessingId(deleteTarget.id);

    try {
      await api.delete(`/api/v1/charges/${deleteTarget.id}`);
      toast.success(t("Charge deleted", "Frais supprimés"));
      setDeleteTarget(null);
      await loadCharges();
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to delete charge", "Échec de la suppression des frais"),
        ),
      );
      setDeleteTarget(null);
    } finally {
      setProcessingId("");
    }
  };

  const applyPricing = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!pricingShipment) {
      toast.error(t("Select the shipment", "Sélectionnez l'expédition"));
      return;
    }

    setApplying(true);

    try {
      const res = await api.post("/api/v1/charges/apply-service-pricing", {
        shipmentId: pricingShipment.id,
        replaceExisting,
      });

      toast.success(
        t(
          `Pricing applied. Total ${moneyText(res?.data?.data?.total)}`,
          `Tarification appliquée. Total ${moneyText(res?.data?.data?.total)}`,
        ),
      );
      setPricingOpen(false);
      setPricingShipment(null);
      setReplaceExisting(false);
      setShipmentFilter(pricingShipment.id);
      setPage(1);
      await loadCharges();
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t(
            "Failed to apply service pricing",
            "Échec de l'application de la tarification du service",
          ),
        ),
      );
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          icon={<Receipt size={15} />}
          stat={{
            label: t("Total", "Total"),
            value: meta.total.toLocaleString(),
          }}
          eyebrow={t("Billing", "Facturation")}
          title={t("Charges", "Frais")}
          subtitle={t(
            "Freight, handling, packaging, insurance and other fees of each shipment. Invoices are built from these charges.",
            "Fret, manutention, emballage, assurance et autres frais de chaque expédition. Les factures sont établies à partir de ces frais.",
          )}
          actions={
            <>
              <button
                type="button"
                onClick={() => void loadCharges()}
                disabled={loading}
                className={secondaryButton}
              >
                <RefreshCw size={16} />
                {loading
                  ? t("Refreshing...", "Actualisation...")
                  : t("Refresh", "Actualiser")}
              </button>

              <button
                type="button"
                className={secondaryButton}
                onClick={() => setPricingOpen(true)}
              >
                <Wand2 size={16} />
                {t(
                  "Apply Service Pricing",
                  "Appliquer la tarification du service",
                )}
              </button>
            </>
          }
        />

        {/* Create form on top, list below */}
        <ChargeForm
          key={formKey}
          mode="create"
          embedded
          onSuccess={() => {
            setFormKey((prev) => prev + 1);
            void loadCharges();
          }}
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                  {t("All Charges", "Tous les frais")}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {meta.total.toLocaleString()}{" "}
                  {t("records · total", "enregistrements · total")}{" "}
                  <strong>{moneyText(totalAmount)}</strong>
                  {shipmentFilter && (
                    <>
                      {" "}
                      {t(
                        "· one shipment only ·",
                        "· une seule expédition ·",
                      )}{" "}
                      <button
                        type="button"
                        className="font-medium text-blue-600 hover:underline"
                        onClick={() => {
                          setShipmentFilter("");
                          setPage(1);
                        }}
                      >
                        {t("Show all", "Tout afficher")}
                      </button>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input
                className={`${inputClass} mt-0`}
                placeholder={t(
                  "Search description or tracking number...",
                  "Rechercher description ou numéro de suivi...",
                )}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />

              <select
                className={`${inputClass} mt-0`}
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">
                  {t("All charge types", "Tous les types de frais")}
                </option>
                {CHARGE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            className={`overflow-x-auto rounded-xl border border-slate-200 transition-opacity ${loading ? "opacity-50" : ""}`}
          >
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Shipment", "Expédition")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Type", "Type")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Description", "Description")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Amount", "Montant")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Added", "Ajouté le")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Actions", "Actions")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {charges.map((charge) => (
                  <tr key={charge.id} className="hover:bg-slate-50">
                    <td className="px-4 py-4">
                      {charge.shipment ? (
                        <Link
                          href={`${shipmentBasePath}/${charge.shipment.id}`}
                          className="font-semibold text-blue-700 hover:underline"
                        >
                          {charge.shipment.trackingNumber}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <ChargeTypeBadge value={charge.type} />
                    </td>
                    <td className="max-w-[260px] px-4 py-4 text-slate-700">
                      {charge.description || "—"}
                    </td>
                    <td className="px-4 py-4 text-right font-semibold text-slate-800">
                      {moneyText(charge.amount, charge.shipment?.currency)}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {formatDate(charge.createdAt)}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link
                          href={`${chargeBasePath}/${charge.id}/edit`}
                          className={`${smallButton} bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 hover:bg-blue-600 hover:text-white hover:ring-blue-600`}
                        >
                          {t("Edit", "Modifier")}
                        </Link>
                        <button
                          type="button"
                          disabled={processingId === charge.id}
                          onClick={() => setDeleteTarget(charge)}
                          className={`${smallButton} bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100 hover:bg-rose-600 hover:text-white hover:ring-rose-600`}
                        >
                          {t("Delete", "Supprimer")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!loading && charges.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      {t("No charges found.", "Aucuns frais trouvés.")}
                    </td>
                  </tr>
                )}

                {loading && charges.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      {t("Loading charges...", "Chargement des frais...")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            meta={meta}
            disabled={loading}
            onPageChange={setPage}
            onLimitChange={(value) => {
              setLimit(value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {/* Apply service pricing */}
      {pricingOpen && (
        <Modal
          title={t(
            "Apply Service Pricing",
            "Appliquer la tarification du service",
          )}
          onClose={() => setPricingOpen(false)}
        >
          <form onSubmit={applyPricing} className="space-y-4">
            <p className="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">
              {t(
                "Calculates freight (from the weight), handling and insurance (from the declared value) using the shipment's service type. Zero amounts are skipped.",
                "Calcule le fret (à partir du poids), la manutention et l'assurance (à partir de la valeur déclarée) selon le type de service de l'expédition. Les montants nuls sont ignorés.",
              )}
            </p>

            <ShipmentPicker
              label={t("Shipment *", "Expédition *")}
              mode="any"
              value={pricingShipment}
              onChange={setPricingShipment}
            />

            <label className="flex items-start gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-slate-300"
                checked={replaceExisting}
                onChange={(e) => setReplaceExisting(e.target.checked)}
              />
              <span>
                {t(
                  "Replace existing freight, handling and insurance charges",
                  "Remplacer les frais de fret, de manutention et d'assurance existants",
                )}
                <span className="block text-xs font-normal text-slate-400">
                  {t(
                    "Needed to recalculate. Packaging and other charges are kept.",
                    "Nécessaire pour recalculer. Les frais d'emballage et autres sont conservés.",
                  )}
                </span>
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setPricingOpen(false)}
              >
                {t("Back", "Retour")}
              </button>
              <button type="submit" className={buttonClass} disabled={applying}>
                {applying
                  ? t("Calculating...", "Calcul...")
                  : t("Apply Pricing", "Appliquer la tarification")}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={t("Delete charge", "Supprimer les frais")}
          message={t(
            `Delete this ${deleteTarget.type.toLowerCase()} charge of ${moneyText(deleteTarget.amount, deleteTarget.shipment?.currency)}? This cannot be undone. Charges of an invoiced shipment cannot be deleted.`,
            `Supprimer ces frais (${deleteTarget.type.toLowerCase()}) de ${moneyText(deleteTarget.amount, deleteTarget.shipment?.currency)} ? Cette action est irréversible. Les frais d'une expédition facturée ne peuvent pas être supprimés.`,
          )}
          loading={processingId === deleteTarget.id}
          onConfirm={() => void confirmDelete()}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
