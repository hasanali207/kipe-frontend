"use client";

import api from "@/lib/axios";
import {
  useDashboardPath,
  useConfirm,
  ActiveBadge,
  ConfirmDialog,
  Meta,
  PageHeader,
  Pagination,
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
import { RefreshCw, Users } from "lucide-react";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CUSTOMER_BASE_PATH, Customer, FrequentBadge } from "./customer.shared";
import { useLang } from "../Homepages/LanguageProvider";
import CustomerForm from "./CustomerForm";

export default function CustomerList() {
  const { t } = useLang();
  const [formKey, setFormKey] = useState(0);
  const customerBasePath = useDashboardPath(CUSTOMER_BASE_PATH);
  const { confirm, confirmDialog } = useConfirm();

  // List (paginated)
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [frequentFilter, setFrequentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Row actions
  const [expandedId, setExpandedId] = useState("");
  const [processingId, setProcessingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  // ==========================================================
  // LOADER
  // ==========================================================

  const loadCustomers = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/v1/customers", {
        params: {
          page,
          limit,
          searchTerm: debouncedSearch || undefined,
          isFrequent: frequentFilter || undefined,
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

      setCustomers(list);
      setMeta(nextMeta);
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to load customers", "Échec du chargement des clients")),
      );
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, frequentFilter, statusFilter, t]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  // ==========================================================
  // ACTIONS
  // ==========================================================

  const toggleActive = async (customer: Customer) => {
    const next = !customer.isActive;

    if (
      !(await confirm(
        t(
          `${next ? "Activate" : "Deactivate"} ${customer.name} (${customer.customerNumber})?`,
          `${next ? "Activer" : "Désactiver"} ${customer.name} (${customer.customerNumber}) ?`,
        ),
      ))
    ) {
      return;
    }

    setProcessingId(customer.id);

    try {
      await api.patch(`/api/v1/customers/${customer.id}`, { isActive: next });
      toast.success(
        next
          ? t("Customer activated", "Client activé")
          : t("Customer deactivated", "Client désactivé"),
      );
      await loadCustomers();
    } catch (error: any) {
      toast.error(
        errorMessage(error, t("Failed to update customer", "Échec de la mise à jour du client")),
      );
    } finally {
      setProcessingId("");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setProcessingId(deleteTarget.id);

    try {
      await api.delete(`/api/v1/customers/${deleteTarget.id}`);
      toast.success(t("Customer deleted", "Client supprimé"));
      setDeleteTarget(null);
      await loadCustomers();
    } catch (error: any) {
      // 409: customer has shipments / invoices -> backend message explains
      toast.error(
        errorMessage(error, t("Failed to delete customer", "Échec de la suppression du client")),
      );
      setDeleteTarget(null);
    } finally {
      setProcessingId("");
    }
  };

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          icon={<Users size={15} />}
          stat={{ label: t("Total", "Total"), value: meta.total.toLocaleString() }}
          eyebrow={t("Customers", "Clients")}
          title={t("Customer Management", "Gestion des clients")}
          subtitle={t(
            "Sender and receiver profiles used when booking shipments.",
            "Profils d'expéditeurs et de destinataires utilisés lors de la réservation des expéditions.",
          )}
          actions={
            <>
              <button
                type="button"
                onClick={() => void loadCustomers()}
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
        <CustomerForm
          key={formKey}
          mode="create"
          embedded
          onSuccess={() => {
            setFormKey((prev) => prev + 1);
            void loadCustomers();
          }}
        />

        <div className={cardClass}>
          <div className="mb-4 flex flex-col gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
                {t("All Customers", "Tous les clients")}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {meta.total.toLocaleString()} {t("records", "enregistrements")}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <input
                className={`${inputClass} mt-0`}
                placeholder={t(
                  "Search name, number, phone, email, city...",
                  "Rechercher nom, numéro, téléphone, e-mail, ville...",
                )}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />

              <select
                className={`${inputClass} mt-0`}
                value={frequentFilter}
                onChange={(e) => {
                  setFrequentFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t("All customers", "Tous les clients")}</option>
                <option value="true">{t("Frequent only", "Réguliers uniquement")}</option>
                <option value="false">{t("Not frequent", "Non réguliers")}</option>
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
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Number", "Numéro")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Customer", "Client")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Contact", "Contact")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Location", "Emplacement")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Sent / Received", "Envoyées / Reçues")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">{t("Status", "Statut")}</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Actions", "Actions")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {customers.map((customer) => (
                  <Fragment key={customer.id}>
                    <tr className="group transition-colors hover:bg-blue-50/50">
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          className="font-semibold text-blue-700 hover:underline"
                          onClick={() =>
                            setExpandedId((prev) => (prev === customer.id ? "" : customer.id))
                          }
                        >
                          {customer.customerNumber}
                        </button>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-800">
                          {customer.name}
                          {customer.isFrequent && <FrequentBadge />}
                        </p>
                        <p className="text-xs text-slate-500">{customer.companyName || ""}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-slate-800">{customer.phone}</p>
                        <p className="text-xs text-slate-500">{customer.email || ""}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-slate-800">{customer.city || "—"}</p>
                        <p className="text-xs text-slate-500">{customer.country || ""}</p>
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        {customer._count?.sentShipments ?? 0} /{" "}
                        {customer._count?.receivedShipments ?? 0}
                      </td>
                      <td className="px-4 py-4">
                        <ActiveBadge active={customer.isActive} />
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Link
                            href={`${customerBasePath}/${customer.id}/edit`}
                            className={`${smallButton} bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 hover:bg-blue-600 hover:text-white hover:ring-blue-600`}
                          >
                            {t("Edit", "Modifier")}
                          </Link>

                          <button
                            type="button"
                            disabled={processingId === customer.id}
                            onClick={() => void toggleActive(customer)}
                            className={`${smallButton} ${
                              customer.isActive
                                ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100 hover:bg-amber-500 hover:text-white hover:ring-amber-500"
                                : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100 hover:bg-emerald-500 hover:text-white hover:ring-emerald-500"
                            }`}
                          >
                            {customer.isActive
                              ? t("Deactivate", "Désactiver")
                              : t("Activate", "Activer")}
                          </button>

                          <button
                            type="button"
                            disabled={processingId === customer.id}
                            onClick={() => setDeleteTarget(customer)}
                            className={`${smallButton} bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100 hover:bg-rose-600 hover:text-white hover:ring-rose-600`}
                          >
                            {t("Delete", "Supprimer")}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {expandedId === customer.id && (
                      <tr className="bg-slate-50/80">
                        <td colSpan={7} className="px-4 py-4">
                          <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
                            <p>
                              WhatsApp: <strong>{customer.whatsapp || "—"}</strong>
                            </p>
                            <p>
                              {t("Address:", "Adresse :")}{" "}
                              <strong>{customer.address || "—"}</strong>
                            </p>
                            <p>
                              {t("Notes:", "Notes :")} <strong>{customer.notes || "—"}</strong>
                            </p>
                            <p>
                              {t("Created:", "Créé le :")}{" "}
                              <strong>{formatDate(customer.createdAt)}</strong>
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}

                {!loading && customers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      {t("No customers found.", "Aucun client trouvé.")}
                    </td>
                  </tr>
                )}

                {loading && customers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      {t("Loading customers...", "Chargement des clients...")}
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

      {deleteTarget && (
        <ConfirmDialog
          title={t(
            `Delete ${deleteTarget.customerNumber}`,
            `Supprimer ${deleteTarget.customerNumber}`,
          )}
          message={t(
            `Delete "${deleteTarget.name}"? This cannot be undone. A customer that already has shipments, invoices or a portal account cannot be deleted - deactivate the customer instead.`,
            `Supprimer "${deleteTarget.name}" ? Cette action est irréversible. Un client qui possède déjà des expéditions, des factures ou un compte portail ne peut pas être supprimé - désactivez-le plutôt.`,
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
