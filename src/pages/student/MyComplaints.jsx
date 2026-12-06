import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Filter } from "lucide-react";
import { Navbar } from "../../components/Navbar";
import { StatusBadge } from "../../components/StatusBadge";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
} from "../../components/StateViews";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { fetchComplaints, formatFriendlyError } from "../../services/api";

const CATEGORIES = [
  "All",
  "Water",
  "Electricity",
  "Furniture",
  "Cleaning",
  "AC / Fan",
  "Internet",
  "Other / Not listed",
];

export function MyComplaints() {
  const { profile } = useAuth();
  const { t, tv } = useLanguage();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'active' | 'fixed'
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchComplaints({ studentId: profile.id });
      setItems(data);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter === "active" && item.status === "Fixed") return false;
      if (statusFilter === "fixed" && item.status !== "Fixed") return false;
      if (categoryFilter !== "All" && item.category !== categoryFilter)
        return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const match =
          item.ticket_code?.toLowerCase().includes(q) ||
          item.category?.toLowerCase().includes(q) ||
          item.location_label?.toLowerCase().includes(q) ||
          item.title?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [items, statusFilter, categoryFilter, search]);

  const activeCount = items.filter((i) => i.status !== "Fixed").length;
  const fixedCount = items.filter((i) => i.status === "Fixed").length;

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <p className="eyebrow">{t("studentWorkspace")}</p>
          <h1 className="page-title">{t("myComplaints")}</h1>
        </div>

        <div className="hf-filter-row">
          {[
            { id: "all", label: t("All") },
            { id: "active", label: t("Active") },
            { id: "fixed", label: t("Fixed") },
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              className={`hf-chip ${statusFilter === chip.id ? "active" : ""}`}
              onClick={() => setStatusFilter(chip.id)}
            >
              <Filter size={13} />
              <span>{chip.label}</span>
              {statusFilter === chip.id && <Check size={13} />}
            </button>
          ))}
        </div>

        <div className="grid-2" style={{ marginBottom: "1.25rem" }}>
          <div className="hf-field">
            <label className="hf-label" htmlFor="mc-search">
              {t("Search")}
            </label>
            <input
              id="mc-search"
              type="text"
              className="hf-input"
              placeholder={t("Ticket ID or category")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="hf-field">
            <label className="hf-label" htmlFor="mc-cat">
              {t("Category")}
            </label>
            <select
              id="mc-cat"
              className="hf-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "All" ? t("All") : tv(cat)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No complaints match your filter"
            description="Try clearing your search or submit a new complaint for your room."
            actionLabel="Report Complaint"
            onAction={() => navigate("/student/report")}
          />
        ) : (
          <section className="hf-table-card">
            <div className="hf-table-card-head">
              <div className="hf-table-card-head-left">
                <h2>{t("Complaint History")}</h2>
                <div
                  className="hf-header-counts"
                  aria-label={t("Complaint History")}
                >
                  <span className="hf-orange-pill">
                    {t("Showing: {count}", { count: filtered.length })}
                  </span>
                  <span className="hf-orange-pill">
                    {t("Active: {count}", { count: activeCount })}
                  </span>
                  <span className="hf-orange-pill">
                    {t("Fixed: {count}", { count: fixedCount })}
                  </span>
                </div>
              </div>
            </div>
            <div className="hf-table-scroll">
              <table className="hf-table">
                <thead>
                  <tr>
                    <th>{t("TICKET")}</th>
                    <th>{t("LOCATION")}</th>
                    <th>{t("CATEGORY")}</th>
                    <th>{t("STATUS")}</th>
                    <th>{t("ACTION")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id}>
                      <td className="hf-ticket-code">{item.ticket_code}</td>
                      <td>{item.location_label}</td>
                      <td>{tv(item.category)}</td>
                      <td>
                        <StatusBadge value={item.status} />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="hf-btn hf-btn-secondary hf-btn-sm"
                          onClick={() =>
                            navigate(`/student/complaints/${item.id}`)
                          }
                        >
                          {t("View details")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
