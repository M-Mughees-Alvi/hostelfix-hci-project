import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ChevronLeft, Filter } from "lucide-react";
import { Navbar } from "../../components/Navbar";
import { StatusBadge } from "../../components/StatusBadge";
import { ConfirmModal } from "../../components/ConfirmModal";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
} from "../../components/StateViews";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import {
  adminCreateUser,
  adminDeleteUser,
  adminUpdateUserProfile,
  fetchAllProfiles,
  fetchHostelStructure,
  formatFriendlyError,
} from "../../services/api";

export function ManageUsersRoles() {
  const { profile: currentAdmin } = useAuth();
  const { lang, t, tv } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [chip, setChip] = useState("all"); // 'all' | 'students' | 'staff'
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");

  const [editUser, setEditUser] = useState(null);
  const [editRole, setEditRole] = useState("student");
  const [editRoomId, setEditRoomId] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(null);

  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRegId, setNewRegId] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("student");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [all, struct] = await Promise.all([
        fetchAllProfiles(),
        fetchHostelStructure(),
      ]);
      setUsers(all);
      setBuildings(struct.buildings);
      setRooms(struct.rooms);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (chip === "students" && u.role !== "student") return false;
      if (chip === "staff" && u.role === "student") return false;
      if (roleFilter !== "All" && u.role !== roleFilter.toLowerCase())
        return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          u.full_name?.toLowerCase().includes(q) ||
          u.registration_id?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [users, chip, roleFilter, search]);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editUser) return;
    setBusy(true);
    try {
      const rm = rooms.find((r) => r.id === editRoomId);
      await adminUpdateUserProfile(editUser.id, {
        role: editRole,
        room_id: editRoomId || null,
        floor_id: rm?.floor_id || null,
        building_id: rm?.building_id || null,
      });
      addToast(t("Updated role and location for {name}.", { name: editUser.full_name }));
      setEditUser(null);
      await load();
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError("");
    try {
      await adminDeleteUser(deleteTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      addToast(t('Deleted user "{name}".', { name: deleteTarget.full_name }));
      setDeleteTarget(null);
    } catch (err) {
      setError(formatFriendlyError(err));
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminCreateUser({
        fullName: newName,
        email: newEmail,
        password: newPassword,
        registrationId: newRegId,
        role: newRole,
      });
      addToast(t("Account created for {name}.", { name: newName }));
      setAddOpen(false);
      setNewName("");
      setNewEmail("");
      setNewRegId("");
      setNewPassword("");
      await load();
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <button
            type="button"
            className="back-link"
            onClick={() => navigate("/admin")}
          >
            <ChevronLeft size={15} className="hf-rtl-flip" />
            <span>{t("Dashboard")}</span>
          </button>
          <p className="eyebrow">{t("adminWorkspace")}</p>
          <h1 className="page-title">{t("Manage Users & Roles")}</h1>
        </div>

        <div className="hf-filter-row">
          {[
            { id: "all", label: t("All users") },
            { id: "students", label: t("Students") },
            { id: "staff", label: t("Staff") },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              className={`hf-chip ${chip === c.id ? "active" : ""}`}
              onClick={() => setChip(c.id)}
            >
              <Filter size={13} />
              <span>{c.label}</span>
              {chip === c.id && <Check size={13} />}
            </button>
          ))}
        </div>

        <div
          className="row-between"
          style={{ marginBottom: "1.25rem", alignItems: "flex-end" }}
        >
          <div className="grid-2" style={{ flex: 1, minWidth: "18rem" }}>
            <div className="hf-field">
              <label className="hf-label" htmlFor="usr-search">
                {t("Search")}
              </label>
              <input
                id="usr-search"
                className="hf-input"
                placeholder={t("Name / registration ID")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="hf-field">
              <label className="hf-label" htmlFor="usr-role">
                {t("Role")}
              </label>
              <select
                id="usr-role"
                className="hf-select"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="All">{t("All roles")}</option>
                <option value="Student">{tv("Student")}</option>
                <option value="Technician">{tv("Technician")}</option>
                <option value="Warden">{tv("Warden")}</option>
                <option value="Admin">{tv("Admin")}</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            className="hf-btn hf-btn-primary hf-btn-sm"
            onClick={() => setAddOpen(true)}
          >
            {t("+ Add user")}
          </button>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching accounts"
            description="Adjust your search or role filter to locate a resident or staff member."
          />
        ) : (
          <section className="hf-table-card">
            <div className="hf-table-card-head">
              <h2>{t("Account directory")}</h2>
              <span className="hf-header-meta">
                {lang === "ur"
                  ? t("{count} accounts", { count: filtered.length })
                  : `${filtered.length} account${filtered.length === 1 ? "" : "s"}`}
              </span>
            </div>
            <div className="hf-table-scroll">
              <table className="hf-table">
                <thead>
                  <tr>
                    <th>{t("NAME")}</th>
                    <th>{t("ROLE")}</th>
                    <th>{t("ASSIGNED LOCATION")}</th>
                    <th>{t("ACTION")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => {
                    const roleDisplay =
                      u.role.charAt(0).toUpperCase() + u.role.slice(1);
                    const techInfo = Array.isArray(u.technician_profile)
                      ? u.technician_profile[0]
                      : u.technician_profile;
                    const loc =
                      u.role === "technician"
                        ? techInfo?.service_location || t("Maintenance Office A")
                        : u.building?.name
                          ? `${u.building.name}${u.room?.name ? ` . ${u.room.name}` : ""}`
                          : t("Unassigned");
                    const isSelf = currentAdmin?.id === u.id;

                    return (
                      <tr key={u.id}>
                        <td className="hf-ticket-code">
                          {u.full_name}
                          <div
                            style={{
                              fontSize: "0.75rem",
                              fontWeight: 400,
                              color: "var(--text-muted)",
                            }}
                          >
                            {u.registration_id || u.email}
                          </div>
                        </td>
                        <td>
                          <StatusBadge value={roleDisplay} />
                        </td>
                        <td>{loc}</td>
                        <td>
                          <div className="row-wrap" style={{ justifyContent: "center" }}>
                            <button
                              type="button"
                              className="hf-btn hf-btn-secondary hf-btn-sm"
                              onClick={() => {
                                setEditUser(u);
                                setEditRole(u.role);
                                setEditRoomId(u.room_id || "");
                              }}
                            >
                              {t("Edit")}
                            </button>
                            <button
                              type="button"
                              className="hf-btn hf-btn-secondary hf-btn-sm"
                              disabled={isSelf}
                              title={
                                isSelf
                                  ? t("Cannot delete your own active admin account")
                                  : t("Delete user")
                              }
                              onClick={() => setDeleteTarget(u)}
                            >
                              {t("Delete")}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {editUser && (
        <div className="hf-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hf-modal">
            <h3 className="hf-modal-title">
              {t("Edit {name}", { name: editUser.full_name })}
            </h3>
            <form onSubmit={handleSaveEdit} className="stack-md">
              <div className="hf-field">
                <label className="hf-label" htmlFor="ed-role">
                  {t("Role")}
                </label>
                <select
                  id="ed-role"
                  className="hf-select"
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                >
                  <option value="student">{tv("student")}</option>
                  <option value="technician">{tv("technician")}</option>
                  <option value="warden">{tv("warden")}</option>
                  <option value="admin">{tv("admin")}</option>
                </select>
              </div>
              <div className="hf-field">
                <label className="hf-label" htmlFor="ed-room">
                  {t("Assigned room / location")}
                </label>
                <select
                  id="ed-room"
                  className="hf-select"
                  value={editRoomId}
                  onChange={(e) => setEditRoomId(e.target.value)}
                >
                  <option value="">{t("Unassigned")}</option>
                  {rooms.map((r) => {
                    const b = buildings.find(
                      (item) => item.id === r.building_id,
                    );
                    return (
                      <option key={r.id} value={r.id}>
                        {b ? `${b.name} . ` : ""}
                        {r.name}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => setEditUser(null)}
                >
                  {t("Cancel")}
                </button>
                <button
                  type="submit"
                  className="hf-btn hf-btn-primary hf-btn-sm"
                  disabled={busy}
                >
                  {busy ? t("Saving...") : t("Save changes")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {addOpen && (
        <div className="hf-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hf-modal">
            <h3 className="hf-modal-title">{t("Add user account")}</h3>
            <form onSubmit={handleAddUser} className="stack-md">
              <div className="hf-field">
                <label className="hf-label" htmlFor="nu-name">
                  {t("Full name")}
                </label>
                <input
                  id="nu-name"
                  className="hf-input"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </div>
              <div className="grid-2">
                <div className="hf-field">
                  <label className="hf-label" htmlFor="nu-reg">
                    {t("Registration ID")}
                  </label>
                  <input
                    id="nu-reg"
                    className="hf-input"
                    value={newRegId}
                    onChange={(e) => setNewRegId(e.target.value)}
                    required
                  />
                </div>
                <div className="hf-field">
                  <label className="hf-label" htmlFor="nu-role">
                    {t("Role")}
                  </label>
                  <select
                    id="nu-role"
                    className="hf-select"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                  >
                    <option value="student">{tv("student")}</option>
                    <option value="technician">{tv("technician")}</option>
                    <option value="warden">{tv("warden")}</option>
                    <option value="admin">{tv("admin")}</option>
                  </select>
                </div>
              </div>
              <div className="hf-field">
                <label className="hf-label" htmlFor="nu-email">
                  {t("Email")}
                </label>
                <input
                  id="nu-email"
                  type="email"
                  className="hf-input"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                />
              </div>
              <div className="hf-field">
                <label className="hf-label" htmlFor="nu-pass">
                  {t("Set Password (min 8 chars)")}
                </label>
                <input
                  id="nu-pass"
                  type="password"
                  minLength={8}
                  className="hf-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => setAddOpen(false)}
                >
                  {t("Cancel")}
                </button>
                <button
                  type="submit"
                  className="hf-btn hf-btn-primary hf-btn-sm"
                  disabled={busy}
                >
                  {busy ? t("Creating...") : t("Create user")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={t("Delete {name}?", { name: deleteTarget?.full_name })}
        message={t(
          "This permanently deletes the account for {name} ({email}) from authentication and database records.",
          {
            name: deleteTarget?.full_name,
            email: deleteTarget?.email,
          },
        )}
        confirmLabel="Delete user"
        danger
        busy={busy}
        onConfirm={handleDeleteUser}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
