"use client";

import {
  ROLES,
  ROLE_DESCRIPTION,
  roleLabel,
  type UserRole,
} from "@/app/(WithdashBoardLayOut)/roleAccess";
import { useLang } from "@/components/Homepages/LanguageProvider";
import {
  ActiveBadge,
  ConfirmDialog,
  Field,
  FormShell,
  Modal,
  Pagination,
  PageHeader,
  buttonClass,
  cardClass,
  emptyMeta,
  errorMessage,
  formFooterClass,
  formGridClass,
  inputClass,
  secondaryButton,
  smallButton,
  unwrapList,
  unwrapMeta,
  useDebounce,
  type Meta,
} from "@/components/shared/crud-ui";
import useBranchOptions from "@/components/warehouse-location/useBranchOptions";
import api from "@/lib/axios";
import { selectCurrentUser } from "@/Redux/Features/Auth/authSlice";
import {
  Eye,
  EyeOff,
  Info,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";

// Backend route of the user module (modules/user, mounted as /user)
const USERS_API = "/api/v1/user";

// Logins created here. Customers get theirs through "Invite to portal" / website sign-up.
const STAFF_ROLES: UserRole[] = ROLES.filter((role) => role !== "CUSTOMER");

// Roles that work inside one branch
const BRANCH_ROLES: UserRole[] = ["BRANCH_STAFF", "DELIVERY_STAFF"];

const ROLE_STYLE: Record<UserRole, string> = {
  OWNER: "border-violet-200 bg-violet-50 text-violet-700",
  ADMIN: "border-pink-200 bg-pink-50 text-pink-700",
  BRANCH_STAFF: "border-indigo-200 bg-indigo-50 text-indigo-700",
  DELIVERY_STAFF: "border-amber-200 bg-amber-50 text-amber-700",
  ACCOUNTANT: "border-emerald-200 bg-emerald-50 text-emerald-700",
  CUSTOMER: "border-slate-200 bg-slate-50 text-slate-600",
};

type User = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  preferredLocale: string;
  isActive: boolean;
  branchId?: string | null;
  branch?: { id: string; code: string; name: string } | null;
  customerProfile?: { id: string; customerNumber: string; name: string } | null;
  createdAt: string;
};

type UserForm = {
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  branchId: string;
  preferredLocale: string;
  password: string;
};

const emptyForm: UserForm = {
  name: "",
  email: "",
  phone: "",
  role: "BRANCH_STAFF",
  branchId: "",
  preferredLocale: "FR",
  password: "",
};

export function RoleBadge({ role }: { role: string }) {
  const { lang } = useLang();
  const style = ROLE_STYLE[role as UserRole] ?? ROLE_STYLE.CUSTOMER;

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-bold ${style}`}
    >
      {roleLabel(role, lang)}
    </span>
  );
}

// ----------------------------------------------------------------------
// form (create on top of the page, edit in a window)
// ----------------------------------------------------------------------

function UserFields({
  form,
  setForm,
  editing,
  canManageOwners,
  compact = false,
}: {
  form: UserForm;
  setForm: React.Dispatch<React.SetStateAction<UserForm>>;
  editing: boolean;
  canManageOwners: boolean;
  /** two columns (inside a window) instead of four */
  compact?: boolean;
}) {
  const { t, lang } = useLang();
  const { branches, loading: branchesLoading } = useBranchOptions(true);
  const [showPassword, setShowPassword] = useState(false);

  const set =
    (key: keyof UserForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const needsBranch = BRANCH_ROLES.includes(form.role);
  const roles = STAFF_ROLES.filter(
    (role) => role !== "OWNER" || canManageOwners,
  );

  return (
    <>
      <div
        className={
          compact ? "grid grid-cols-1 gap-5 sm:grid-cols-2" : formGridClass
        }
      >
        <Field label={`${t("Full name", "Nom complet")} *`}>
          <input
            className={inputClass}
            value={form.name}
            onChange={set("name")}
            maxLength={120}
            required
          />
        </Field>

        <Field
          label={`${t("Email", "E-mail")} *`}
          hint={t("Used to sign in.", "Sert à se connecter.")}
        >
          <input
            className={inputClass}
            type="email"
            value={form.email}
            onChange={set("email")}
            maxLength={150}
            required
          />
        </Field>

        <Field label={t("Phone", "Téléphone")}>
          <input
            className={inputClass}
            type="tel"
            value={form.phone}
            onChange={set("phone")}
            maxLength={30}
            placeholder="+224 6XX XX XX XX"
          />
        </Field>

        <Field label={t("Language", "Langue")}>
          <select
            className={inputClass}
            value={form.preferredLocale}
            onChange={set("preferredLocale")}
          >
            <option value="FR">Français</option>
            <option value="EN">English</option>
          </select>
        </Field>

        <Field label={`${t("Role", "Rôle")} *`}>
          <select
            className={inputClass}
            value={form.role}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                role: e.target.value as UserRole,
                branchId: BRANCH_ROLES.includes(e.target.value as UserRole)
                  ? prev.branchId
                  : "",
              }))
            }
          >
            {roles.map((role) => (
              <option key={role} value={role}>
                {roleLabel(role, lang)}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label={`${t("Branch", "Agence")}${form.role === "BRANCH_STAFF" ? " *" : ""}`}
          hint={
            needsBranch
              ? t("They work for this branch.", "Rattaché à cette agence.")
              : t("Not needed for this role.", "Inutile pour ce rôle.")
          }
        >
          <select
            className={inputClass}
            value={form.branchId}
            onChange={set("branchId")}
            disabled={!needsBranch || branchesLoading}
          >
            <option value="">
              {branchesLoading
                ? t("Loading...", "Chargement...")
                : t("No branch", "Aucune agence")}
            </option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.code} - {branch.name}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label={`${t("Password", "Mot de passe")}${editing ? "" : " *"}`}
          hint={
            editing
              ? t(
                  "Leave empty to keep the current one.",
                  "Laisser vide pour garder l'actuel.",
                )
              : t("At least 8 characters.", "Au moins 8 caractères.")
          }
        >
          <div className="relative">
            <input
              className={`${inputClass} pr-11`}
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={set("password")}
              autoComplete="new-password"
              minLength={editing ? undefined : 8}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword
                  ? t("Hide password", "Masquer")
                  : t("Show password", "Afficher")
              }
              className="absolute right-2 top-1/2 mt-0.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>
      </div>

      <p className="mt-5 flex items-start gap-2 rounded-xl bg-pink-50 p-3 text-xs leading-5 text-pink-800">
        <Info size={15} className="mt-0.5 shrink-0" />
        <span>
          <strong>{roleLabel(form.role, lang)} :</strong>{" "}
          {t(...ROLE_DESCRIPTION[form.role])}
        </span>
      </p>
    </>
  );
}

const validate = (
  form: UserForm,
  editing: boolean,
  t: (en: string, fr?: string) => string,
) => {
  if (!form.name.trim() || !form.email.trim())
    return t("Name and email are required", "Nom et e-mail obligatoires");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
    return t("Enter a valid email address", "Saisissez un e-mail valide");
  if (!editing && form.password.length < 8)
    return t(
      "Password must be at least 8 characters",
      "Le mot de passe doit avoir au moins 8 caractères",
    );
  if (editing && form.password && form.password.length < 8)
    return t(
      "Password must be at least 8 characters",
      "Le mot de passe doit avoir au moins 8 caractères",
    );
  if (form.role === "BRANCH_STAFF" && !form.branchId)
    return t(
      "Choose the branch of this person",
      "Choisissez l'agence de cette personne",
    );
  return null;
};

const payloadOf = (form: UserForm) => ({
  name: form.name.trim(),
  email: form.email.trim().toLowerCase(),
  phone: form.phone.trim() || undefined,
  role: form.role,
  branchId: BRANCH_ROLES.includes(form.role) ? form.branchId || null : null,
  preferredLocale: form.preferredLocale,
  ...(form.password && { password: form.password }),
});

// ----------------------------------------------------------------------
// page
// ----------------------------------------------------------------------

export default function UsersPage() {
  const { t, lang } = useLang();
  const currentUser = useSelector(selectCurrentUser) as {
    id?: string;
    role?: string;
  } | null;
  const canManageOwners = currentUser?.role === "OWNER";

  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta());
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const debouncedSearch = useDebounce(search);

  const [createForm, setCreateForm] = useState<UserForm>(emptyForm);
  const [creating, setCreating] = useState(false);

  const [editing, setEditing] = useState<User | null>(null);
  const [editForm, setEditForm] = useState<UserForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [statusTarget, setStatusTarget] = useState<User | null>(null);
  const [switching, setSwitching] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);

    const params: Record<string, string | number> = { page, limit };
    if (debouncedSearch.trim()) params.searchTerm = debouncedSearch.trim();
    if (roleFilter) params.role = roleFilter;
    if (statusFilter) params.isActive = statusFilter;

    try {
      const res = await api.get(USERS_API, { params });
      setUsers(unwrapList(res) as User[]);
      setMeta(unwrapMeta(res, page, limit));
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t("Failed to load users", "Échec du chargement des utilisateurs"),
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, roleFilter, statusFilter, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate(createForm, false, t);
    if (problem) {
      toast.error(problem);
      return;
    }

    setCreating(true);
    try {
      await api.post(USERS_API, payloadOf(createForm));
      toast.success(
        t(
          "User created. They can sign in now.",
          "Utilisateur créé. Il peut se connecter.",
        ),
      );
      setCreateForm(emptyForm);
      void load();
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t("Could not create the user", "Impossible de créer l'utilisateur"),
        ),
      );
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (user: User) => {
    setEditing(user);
    setEditForm({
      name: user.name,
      email: user.email,
      phone: user.phone ?? "",
      role: user.role,
      branchId: user.branchId ?? user.branch?.id ?? "",
      preferredLocale: user.preferredLocale || "FR",
      password: "",
    });
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;

    const problem = validate(editForm, true, t);
    if (problem) {
      toast.error(problem);
      return;
    }

    setSaving(true);
    try {
      await api.patch(`${USERS_API}/${editing.id}`, payloadOf(editForm));
      toast.success(
        editForm.password
          ? t(
              "User updated. Their sessions were signed out.",
              "Utilisateur mis à jour. Ses sessions ont été fermées.",
            )
          : t("User updated", "Utilisateur mis à jour"),
      );
      setEditing(null);
      void load();
    } catch (error) {
      toast.error(
        errorMessage(error, t("Could not save", "Échec de l'enregistrement")),
      );
    } finally {
      setSaving(false);
    }
  };

  const switchStatus = async () => {
    if (!statusTarget) return;
    setSwitching(true);
    try {
      await api.patch(`${USERS_API}/${statusTarget.id}/status`, {
        isActive: !statusTarget.isActive,
      });
      toast.success(
        statusTarget.isActive
          ? t("Account switched off", "Compte désactivé")
          : t("Account switched on", "Compte activé"),
      );
      setStatusTarget(null);
      void load();
    } catch (error) {
      toast.error(
        errorMessage(
          error,
          t("Could not change the status", "Impossible de changer le statut"),
        ),
      );
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F7FC] p-3 sm:p-5 lg:p-7">
      <div className="w-full space-y-6">
        <PageHeader
          icon={<UserCog size={15} />}
          eyebrow={t("Administration", "Administration")}
          title={t("Users & access", "Utilisateurs & accès")}
          subtitle={t(
            "Staff logins. The role decides which pages and actions each person has.",
            "Comptes du personnel. Le rôle décide des pages et actions de chacun.",
          )}
          stat={{
            label: t("Total", "Total"),
            value: meta.total.toLocaleString(),
          }}
          actions={
            <>
              <Link href="/dashboard/roles" className={secondaryButton}>
                <ShieldCheck size={16} />
                {t("What each role can do", "Droits par rôle")}
              </Link>
              <button
                type="button"
                onClick={() => void load()}
                disabled={loading}
                className={secondaryButton}
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
                {t("Refresh", "Actualiser")}
              </button>
            </>
          }
        />

        <FormShell
          embedded
          mode="create"
          eyebrow={t("Users", "Utilisateurs")}
          title={t("New user", "Nouvel utilisateur")}
          subtitle={t(
            "Create a staff login. Give them the email and password.",
            "Créez un accès pour un membre du personnel. Transmettez-lui l'e-mail et le mot de passe.",
          )}
        >
          <form onSubmit={create}>
            <UserFields
              form={createForm}
              setForm={setCreateForm}
              editing={false}
              canManageOwners={canManageOwners}
            />
            <div className={formFooterClass}>
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setCreateForm(emptyForm)}
                disabled={creating}
              >
                {t("Clear", "Effacer")}
              </button>
              <button type="submit" className={buttonClass} disabled={creating}>
                {creating && <Loader2 size={16} className="animate-spin" />}
                {t("Create user", "Créer l'utilisateur")}
              </button>
            </div>
          </form>
        </FormShell>

        <div className={cardClass}>
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-800 before:h-5 before:w-1 before:shrink-0 before:rounded-full before:bg-blue-600 before:content-['']">
              {t("All users", "Tous les utilisateurs")}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {meta.total.toLocaleString()} {t("records", "enregistrements")}
            </p>
          </div>

          <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative lg:col-span-2">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                className={`${inputClass} mt-0 pl-10`}
                placeholder={t(
                  "Search name, email, phone...",
                  "Rechercher nom, e-mail, téléphone...",
                )}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className={`${inputClass} mt-0`}
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("All staff roles", "Tous les rôles")}</option>
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {roleLabel(role, lang)}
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

          <div
            className={`overflow-x-auto rounded-xl border border-slate-200 transition-opacity ${loading ? "opacity-50" : ""}`}
          >
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="bg-[#F1F5FB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("User", "Utilisateur")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Role", "Rôle")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Branch", "Agence")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Phone", "Téléphone")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    {t("Status", "Statut")}
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    {t("Actions", "Actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => {
                  const isMe = user.id === currentUser?.id;
                  const locked = user.role === "OWNER" && !canManageOwners;

                  return (
                    <tr
                      key={user.id}
                      className="group transition-colors hover:bg-blue-50/50"
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#e5007d] to-[#ff3d9e] text-xs font-bold text-white">
                            {user.name
                              .split(/\s+/)
                              .slice(0, 2)
                              .map((part) => part[0]?.toUpperCase())
                              .join("")}
                          </span>
                          <span className="min-w-0">
                            <span className="block font-semibold text-slate-800">
                              {user.name}
                              {isMe && (
                                <span className="ml-2 text-[10px] font-bold uppercase text-[#e5007d]">
                                  {t("you", "vous")}
                                </span>
                              )}
                            </span>
                            <span className="block truncate text-xs text-slate-500">
                              {user.email}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        {user.branch ? (
                          `${user.branch.code} - ${user.branch.name}`
                        ) : (
                          <span className="text-slate-400">
                            {t("All branches", "Toutes")}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        {user.phone || "—"}
                      </td>
                      <td className="px-4 py-4">
                        <ActiveBadge active={user.isActive} />
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={locked || user.role === "CUSTOMER"}
                            onClick={() => openEdit(user)}
                            title={
                              locked
                                ? t(
                                    "Only an owner can change an owner",
                                    "Seul un propriétaire peut modifier un propriétaire",
                                  )
                                : undefined
                            }
                            className={`${smallButton} bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 hover:bg-blue-600 hover:text-white hover:ring-blue-600`}
                          >
                            {t("Edit", "Modifier")}
                          </button>
                          <button
                            type="button"
                            disabled={locked || isMe}
                            onClick={() => setStatusTarget(user)}
                            className={`${smallButton} ${
                              user.isActive
                                ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100 hover:bg-amber-500 hover:text-white hover:ring-amber-500"
                                : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100 hover:bg-emerald-500 hover:text-white hover:ring-emerald-500"
                            }`}
                          >
                            {user.isActive
                              ? t("Switch off", "Désactiver")
                              : t("Switch on", "Activer")}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {!loading && users.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-12 text-center text-slate-500"
                    >
                      {t("No users found.", "Aucun utilisateur trouvé.")}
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

      {editing && (
        <Modal
          size="lg"
          title={`${t("Edit", "Modifier")} · ${editing.name}`}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={saveEdit}>
            <UserFields
              form={editForm}
              setForm={setEditForm}
              editing
              canManageOwners={canManageOwners}
              compact
            />
            <div className={formFooterClass}>
              <button
                type="button"
                className={secondaryButton}
                onClick={() => setEditing(null)}
                disabled={saving}
              >
                {t("Cancel", "Annuler")}
              </button>
              <button type="submit" className={buttonClass} disabled={saving}>
                {saving && <Loader2 size={16} className="animate-spin" />}
                {t("Save changes", "Enregistrer")}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {statusTarget && (
        <ConfirmDialog
          tone={statusTarget.isActive ? "danger" : "primary"}
          title={
            statusTarget.isActive
              ? t("Switch off this account?", "Désactiver ce compte ?")
              : t("Switch on this account?", "Activer ce compte ?")
          }
          message={
            statusTarget.isActive
              ? t(
                  `${statusTarget.name} will be signed out and cannot sign in until the account is switched on again. Their history is kept.`,
                  `${statusTarget.name} sera déconnecté et ne pourra plus se connecter tant que le compte n'est pas réactivé. Son historique est conservé.`,
                )
              : t(
                  `${statusTarget.name} can sign in again.`,
                  `${statusTarget.name} pourra de nouveau se connecter.`,
                )
          }
          confirmLabel={
            statusTarget.isActive
              ? t("Switch off", "Désactiver")
              : t("Switch on", "Activer")
          }
          loading={switching}
          onConfirm={() => void switchStatus()}
          onClose={() => setStatusTarget(null)}
        />
      )}
    </div>
  );
}
