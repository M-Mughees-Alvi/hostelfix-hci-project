import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "../../components/Navbar";
import {
  StudentHelpIcon,
  StudentOverviewIcon,
  StudentReportIcon,
} from "../../components/DashboardIcons";
import { StatusBadge } from "../../components/StatusBadge";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
} from "../../components/StateViews";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { fetchComplaints, formatFriendlyError } from "../../services/api";

export function StudentDashboard() {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchComplaints({ studentId: profile.id });
      setComplaints(data);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const activeCount = complaints.filter((c) => c.status !== "Fixed").length;
  const fixedCount = complaints.filter((c) => c.status === "Fixed").length;
  const recent = complaints.slice(0, 5);

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <p className="eyebrow">{t("studentWorkspace")}</p>
          <h1 className="page-title">{t("studentDashboard")}</h1>
        </div>

        <div className="stack-lg">
          <section className="grid-3" aria-label={t("studentDashboard")}>
            <button
              type="button"
              className="hf-dash-card featured"
              onClick={() => navigate("/student/report")}
            >
              <div className="hf-dash-icon-box">
                <StudentReportIcon size={78} />
              </div>
              <div className="hf-dash-body">
                <h2 className="hf-dash-title">{t("Quick action")}</h2>
                <p className="hf-dash-subtitle">
                  {t("Submit a new maintenance issue")}
                  <br />
                  {t("Location defaults to your room")}
                </p>
              </div>
            </button>

            <button
              type="button"
              className="hf-dash-card"
              onClick={() => navigate("/student/complaints")}
            >
              <div className="hf-dash-icon-box">
                <StudentOverviewIcon size={78} />
              </div>
              <div className="hf-dash-body">
                <h2 className="hf-dash-title">{t("Complaint overview")}</h2>
                <div className="hf-dash-stats">
                  <div>
                    <div className="hf-stat-num">{activeCount}</div>
                    <div className="hf-stat-label">{t("Active")}</div>
                  </div>
                  <div>
                    <div className="hf-stat-num">{fixedCount}</div>
                    <div className="hf-stat-label">{t("Fixed")}</div>
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              className="hf-dash-card"
              onClick={() => navigate("/student/help-desk")}
            >
              <div className="hf-dash-icon-box">
                <StudentHelpIcon size={78} />
              </div>
              <div className="hf-dash-body">
                <h2 className="hf-dash-title">{t("Help Desk")}</h2>
                <p className="hf-dash-subtitle">
                  {t("Service categories and working hours")}
                  <br />
                  {t("Technician availability")}
                </p>
              </div>
            </button>
          </section>

          <ErrorBanner message={error} onRetry={load} />

          {loading ? (
            <LoadingState rows={3} />
          ) : recent.length === 0 ? (
            <EmptyState
              title="No complaints reported yet"
              description="Everything looks good in your room. Tap Report Complaint if you notice a maintenance issue."
              actionLabel="Report Complaint"
              onAction={() => navigate("/student/report")}
            />
          ) : (
            <section
              className="hf-table-card"
              aria-label={t("Recent complaints")}
            >
              <div className="hf-table-card-head">
                <div className="hf-table-card-head-left">
                  <h2>{t("Recent complaints")}</h2>
                  <div
                    className="hf-header-counts"
                    aria-label={t("Complaint overview")}
                  >
                    <span className="hf-orange-pill">
                      {t("Total: {count}", { count: complaints.length })}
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
                      <th>{t("ISSUE")}</th>
                      <th>{t("LOCATION")}</th>
                      <th>{t("STATUS")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((item) => (
                      <tr
                        key={item.id}
                        className="clickable"
                        onClick={() =>
                          navigate(`/student/complaints/${item.id}`)
                        }
                      >
                        <td className="hf-ticket-code">{item.ticket_code}</td>
                        <td>{item.title}</td>
                        <td>{item.location_label}</td>
                        <td>
                          <StatusBadge value={item.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
