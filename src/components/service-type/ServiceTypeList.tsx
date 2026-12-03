"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  useConfirm,
  ActiveBadge,
  ConfirmDialog,
  Field,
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
import { RefreshCw, Tags } from "lucide-react";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CARGO_MODE_OPTIONS,
  CargoModeBadge,
  PRICING_TYPE_OPTIONS,
  SERVICE_TYPE_BASE_PATH,
  ServiceType,
  money,
  pricingSummary,
} from "./service-type.shared";
import { useLang } from "../Homepages/LanguageProvider";
import ServiceTypeForm from "./ServiceTypeForm";

type CalcResult = {
  freight: number;
  handling: number;
  insurance: number;
  total: number;
};

export default function ServiceTypeList() {
  const { t } = useLang();
  const [formKey, setFormKey] = useState(0);
  const serviceTypeBasePath = useDashboardPath(SERVICE_TYPE_BASE_PATH);
  const { confirm, confirmDialog } = useConfirm();

  // List (paginated)
  const [items, setItems] = useState<ServiceType[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [modeFilter, setModeFilter] = useState("");
  const [pricingFilter, setPricingFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Row actions
  const [expandedId, setExpandedId] = useState("");
  const [processingId, setProcessingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ServiceType | null>(null);

  // Price calculator
  const [calcTarget, setCalcTarget] = useState<ServiceType | null>(null);
  const [calcWeight, setCalcWeight] = useState("");
  const [calcValue, setCalcValue] = useState("");
  const [calcResult, setCalcResult] = useState<CalcResult | null>(null);
  const [calculating, setCalculating] = useState(false);

  // ==========================================================
  // LOADER
  // ==========================================================

  const loadItems = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/service-types", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          cargoMode: modeFilter || undefined,
          pricingType: pricingFilter || undefined,
          isActive: statusFilter || undefined,
        },
      });

      const nextMeta = unwrapMeta(res, page, limit);
      const list = unwrapList(res);

      // current page became empty -> go to the last page
      if (list.length === 0 && page > 1 && nextMeta.total > 0) {
        setPage(Math.max(1, Math.ceil(nextMeta.total / limit)));
        return;
      }

      setItems(list);
      setMeta(nextMeta);
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to load service types", "Échec du chargement des types de service"),
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, modeFilter, pricingFilter, statusFilter, t]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  // ==========================================================
  // ACTIONS
  // ==========================================================

  const toggleActive = async (item: ServiceType) => {
    const next = !item.isActive;

    if (
      !(await confirm(
        t(
          `${next ? "Activate" : "Deactivate"} ${item.name} (${item.code})?`,
          `${next ? "Activer" : "Désactiver"} ${item.name} (${item.code}) ?`,
        ),
      ))
    ) {
      return;
    }

    setProcessingId(item.id);

    try {
      await api.patch(`/api/v1/service-types/${item.id}`, { isActive: next });
      toast.success(
        next
          ? t("Service type activated", "Type de service activé")
          : t("Service type deactivated", "Type de service désactivé"),
      );
      await loadItems();
    } catch (error: any) {
      toast.error(
        errorMessage(
          error,
          t("Failed to update service type", "Échec de la mise à jour du type de service"),
        ),
      );
    } finally {
      setProcessingId("");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setProcessingId(deleteTarget.id);

    try {
      await api.delete(`/api/v1/service-types/${deleteTarget.id}`);
      toast.success(t("Service type deleted", "Type de service supprimé"));
      setDeleteTarget(null);
      await loadItems();
    } catch (error: any) {
      // 409: shipments use it -> backend message tells the user to deactivate
      toast.error(
        errorMessage(
          error,
          t("Failed to delete service type", "Échec de la suppression du type de service"),
        ),
      );
      setDeleteTarget(null);
    } finally {
      setProcessingId("");
    }
  };

  const openCalculator = (item: ServiceType) => {
    setCalcTarget(item);
    setCalcWeight("");
    setCalcValue("");
    setCalcResult(null);
  };

  const runCalculator = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!calcTarget) return;

    const weight = Number(calcWeight);
    const declaredValue = calcValue === "" ? undefined : Number(calcValue);

    if (calcWeight === "" || Number.isNaN(weight) || weight < 0) {
      toast.error(t("Enter a valid weight", "Saisissez un poids valide"));
      return;
    }

    if (declaredValue !== undefined && (Number.isNaN(declaredValue) || declaredValue < 0)) {
      toast.error(t("Enter a valid declared value", "Saisissez une valeur déclarée valide"));
      return;
    }

    setCalculating(true);

    try {
      const res = await api.post(`/api/v1/service-types/${calcTarget.id}/calculate`, {
        weight,
        declaredValue,
      });
      setCalcResult(res?.data?.data as CalcResult);
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to calculate charge", "Échec du calcul des frais")),
      );
    } finally {
      setCalculating(false);
    }
  };

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          icon={<Tags size={15} />}
          stat={{ label: t("Total", "Total"), value: meta.total.toLocaleString() }}
          eyebrow={t("Pricing", "Tarification")}
          title={t("Service Types", "Types de service")}
          subtitle={t(
            "Configure services and their pricing rules (flat or weight based).",
            "Configurez les services et leurs règles de tarification (fixe ou au poids).",
          )}
          actions={
            <>
              <button
                type="button"
                onClick={() => void loadItems()}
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
        <ServiceTypeForm
          key={formKey}
          mode="create"
          embedded
          onSuccess={() => {
            setFormKey((prev) => prev + 1);
            void loadItems();
          }}
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                {t("All Service Types", "Tous les types de service")}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {meta.total.toLocaleString()} {t("records", "enregistrements")}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                className={`${inputClass} mt-0`}
                placeholder={t(
                  "Search code, name, description...",
                  "Rechercher code, nom, description...",
                )}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />

              <select
                className={`${inputClass} mt-0`}
                value={modeFilter}
                onChange={(e) => {
                  setModeFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t("All cargo modes", "Tous les modes de fret")}</option>
                {CARGO_MODE_OPTIONS.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={pricingFilter}
                onChange={(e) => {
                  setPricingFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t("All pricing types", "Tous les types de tarification")}</option>
                {PRICING_TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {type.replaceAll("_", " ")}
                  </option>
                ))}
              </select>

              <select
                className={`${inputClass} mt-0`}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t("All statuses", "Tous les statuts")}</option>
                <option value="true">{t("Active", "Actif")}</option>
                <option value="false">{t("Inactive", "Inactif")}</option>
              </select>
            </div>
          </div>

          <div
            className={`overflow-x-auto rounded-xl border border-slate-200 transition-opacity ${
              loading ? "opacity-50" : ""
            }`}
          >
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Code", "Code")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Name", "Nom")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Mode", "Mode")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Pricing", "Tarification")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Est. Days", "Délai est.")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Shipments", "Expéditions")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Status", "Statut")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Actions", "Actions")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <Fragment key={item.id}>
                    <tr className="group transition-colors hover:bg-blue-50/50">
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          className="font-semibold text-blue-700 hover:underline"
                          onClick={() => setExpandedId((prev) => (prev === item.id ? "" : item.id))}
                        >
                          {item.code}
                        </button>
                      </td>
                      <td className="px-4 py-4 font-medium text-slate-800">{item.name}</td>
                      <td className="px-4 py-4">
                        <CargoModeBadge value={item.cargoMode} />
                      </td>
                      <td className="px-4 py-4 text-slate-700">{pricingSummary(item)}</td>
                      <td className="px-4 py-4 text-slate-700">{item.estimatedDays ?? "—"}</td>
                      <td className="px-4 py-4 text-slate-700">
                        {(item._count?.shipments ?? 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-4">
                        <ActiveBadge active={item.isActive} />
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openCalculator(item)}
                            disabled={!item.isActive}
                            className={`${smallButton} bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-blue-50 hover:text-blue-700 hover:ring-blue-200`}
                          >
                            {t("Calculate", "Calculer")}
                          </button>

                          <Link
                            href={`${serviceTypeBasePath}/${item.id}/edit`}
                            className={`${smallButton} bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 hover:bg-blue-600 hover:text-white hover:ring-blue-600`}
                          >
                            {t("Edit", "Modifier")}
                          </Link>

                          <button
                            type="button"
                            disabled={processingId === item.id}
                            onClick={() => void toggleActive(item)}
                            className={`${smallButton} ${
                              item.isActive
                                ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100 hover:bg-amber-500 hover:text-white hover:ring-amber-500"
                                : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100 hover:bg-emerald-500 hover:text-white hover:ring-emerald-500"
                            }`}
                          >
                            {item.isActive
                              ? t("Deactivate", "Désactiver")
                              : t("Activate", "Activer")}
                          </button>

                          <button
                            type="button"
                            disabled={processingId === item.id}
                            onClick={() => setDeleteTarget(item)}
                            className={`${smallButton} bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100 hover:bg-rose-600 hover:text-white hover:ring-rose-600`}
                          >
                            {t("Delete", "Supprimer")}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {expandedId === item.id && (
                      <tr className="bg-slate-50/80">
                        <td colSpan={8} className="px-4 py-4">
                          <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
                            <p>
                              {t("Base charge:", "Frais de base :")}{" "}
                              <strong>{money(item.baseCharge)}</strong>
                            </p>
                            <p>
                              {t("Per-kg rate:", "Tarif au kg :")}{" "}
                              <strong>{money(item.perKgRate)}</strong>
                            </p>
                            <p>
                              {t("Minimum charge:", "Frais minimum :")}{" "}
                              <strong>{money(item.minCharge)}</strong>
                            </p>
                            <p>
                              {t("Handling fee:", "Frais de manutention :")}{" "}
                              <strong>{money(item.handlingFee)}</strong>
                            </p>
                            <p>
                              {t("Insurance rate:", "Taux d'assurance :")}{" "}
                              <strong>{Number(item.insuranceRatePercent)}%</strong>
                            </p>
                            <p>
                              {t("Created:", "Créé le :")}{" "}
                              <strong>{formatDate(item.createdAt)}</strong>
                            </p>
                            <p className="sm:col-span-2">
                              {t("Description:", "Description :")}{" "}
                              <strong>{item.description || "—"}</strong>
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}

                {!loading && items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      {t("No service types found.", "Aucun type de service trouvé.")}
                    </td>
                  </tr>
                )}

                {loading && items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      {t("Loading service types...", "Chargement des types de service...")}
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

      {/* Price calculator */}
      {calcTarget && (
        <Modal
          title={t(
            `Calculate charge - ${calcTarget.code}`,
            `Calcul des frais - ${calcTarget.code}`,
          )}
          onClose={() => setCalcTarget(null)}
        >
          <form onSubmit={runCalculator} className="space-y-4">
            <p className="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">
              {pricingSummary(calcTarget)} {t("· minimum", "· minimum")}{" "}
              {money(calcTarget.minCharge)} {t("· handling", "· manutention")}{" "}
              {money(calcTarget.handlingFee)} {t("· insurance", "· assurance")}{" "}
              {Number(calcTarget.insuranceRatePercent)}%
            </p>

            <Field label={t("Weight (kg) *", "Poids (kg) *")}>
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.001"
                value={calcWeight}
                onChange={(e) => setCalcWeight(e.target.value)}
              />
            </Field>

            <Field
              label={t("Declared Value", "Valeur déclarée")}
              hint={t("Used for the insurance charge.", "Utilisée pour le calcul de l'assurance.")}
            >
              <input
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                value={calcValue}
                onChange={(e) => setCalcValue(e.target.value)}
              />
            </Field>

            {calcResult && (
              <div className="space-y-1.5 rounded-xl border border-slate-200 p-3 text-sm">
                <p className="flex justify-between">
                  <span className="text-slate-500">{t("Freight", "Fret")}</span>
                  <strong>{money(calcResult.freight)}</strong>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-500">{t("Handling", "Manutention")}</span>
                  <strong>{money(calcResult.handling)}</strong>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-500">{t("Insurance", "Assurance")}</span>
                  <strong>{money(calcResult.insurance)}</strong>
                </p>
                <p className="flex justify-between border-t border-slate-100 pt-2 text-base">
                  <span className="font-semibold text-slate-700">{t("Total", "Total")}</span>
                  <strong className="text-blue-700">{money(calcResult.total)}</strong>
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className={secondaryButton} onClick={() => setCalcTarget(null)}>
                {t("Close", "Fermer")}
              </button>
              <button type="submit" className={buttonClass} disabled={calculating}>
                {calculating ? t("Calculating...", "Calcul...") : t("Calculate", "Calculer")}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={t(`Delete ${deleteTarget.code}`, `Supprimer ${deleteTarget.code}`)}
          message={t(
            `Delete "${deleteTarget.name}"? This cannot be undone. A service type already used by shipments cannot be deleted - deactivate it instead.`,
            `Supprimer "${deleteTarget.name}" ? Cette action est irréversible. Un type de service déjà utilisé par des expéditions ne peut pas être supprimé - désactivez-le plutôt.`,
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
