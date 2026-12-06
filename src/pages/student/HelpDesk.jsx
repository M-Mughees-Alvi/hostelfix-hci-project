import { useCallback, useEffect, useMemo, useState } from "react";
import { Navbar } from "../../components/Navbar";
import { StatusBadge } from "../../components/StatusBadge";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
} from "../../components/StateViews";
import { useLanguage } from "../../context/LanguageContext";
import {
  fetchMaintenanceServices,
  fetchTechniciansWithWorkload,
  formatFriendlyError,
} from "../../services/api";

export function HelpDesk() {
  const { t, tv } = useLanguage();
  const [tab, setTab] = useState("services"); // 'services' | 'availability'
  const [search, setSearch] = useState("");
  const [services, setServices] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [srv, techs] = await Promise.all([
        fetchMaintenanceServices(),
        fetchTechniciansWithWorkload(),
      ]);
      setServices(srv);
      setTechnicians(techs);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return services;
    return services.filter(
      (s) =>
        s.service_name.toLowerCase().includes(q) ||
        s.specialty.toLowerCase().includes(q) ||
        s.office_location.toLowerCase().includes(q),
    );
  }, [services, search]);

  const filteredTechs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return technicians;
    return technicians.filter(
      (tech) =>
        tech.full_name.toLowerCase().includes(q) ||
        (tech.techInfo?.specialty || "").toLowerCase().includes(q),
    );
  }, [technicians, search]);

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <p className="eyebrow">{t("studentWorkspace")}</p>
          <h1 className="page-title">{t("helpDesk")}</h1>
        </div>

        <div className="hf-tabs">
          <button
            type="button"
            className={`hf-tab ${tab === "services" ? "active" : ""}`}
            onClick={() => setTab("services")}
          >
            {t("Services")}
          </button>
          <button
            type="button"
            className={`hf-tab ${tab === "availability" ? "active" : ""}`}
            onClick={() => setTab("availability")}
          >
            {t("Availability")}
          </button>
        </div>

        <div className="hf-field" style={{ marginBottom: "1.25rem" }}>
          <label className="hf-label" htmlFor="hd-search">
            {t("Search service")}
          </label>
          <input
            id="hd-search"
            type="text"
            className="hf-input"
            placeholder={t("Category or specialty")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={4} />
        ) : tab === "services" ? (
          filteredServices.length === 0 ? (
            <EmptyState
              title="No matching maintenance services"
              description="Try a different keyword such as Plumbing, Electrical, Carpentry, or IT."
            />
          ) : (
            <section className="hf-table-card">
              <div className="hf-table-card-head">
                <div className="hf-table-card-head-left">
                  <h2>{t("Available maintenance services")}</h2>
                  <div
                    className="hf-header-counts"
                    aria-label={t("Available maintenance services")}
                  >
                    <span className="hf-orange-pill">
                      {t("Services: {count}", {
                        count: filteredServices.length,
                      })}
                    </span>
                    <span className="hf-orange-pill">
                      {t("Available: {count}", {
                        count: filteredServices.filter(
                          (s) => s.availability === "Available",
                        ).length,
                      })}
                    </span>
                  </div>
                </div>
              </div>
              <div className="hf-table-scroll">
                <table className="hf-table">
                  <thead>
                    <tr>
                      <th>{t("SERVICE")}</th>
                      <th>{t("HOURS")}</th>
                      <th>{t("OFFICE / LOCATION")}</th>
                      <th>{t("AVAILABILITY")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredServices.map((srv) => (
                      <tr key={srv.id}>
                        <td className="hf-ticket-code">
                          {tv(srv.service_name)}
                        </td>
                        <td>{srv.hours}</td>
                        <td>{srv.office_location}</td>
                        <td>
                          <StatusBadge value={srv.availability} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )
        ) : filteredTechs.length === 0 ? (
          <EmptyState
            title="No technicians match your search"
            description="Clear the filter to see all maintenance staff schedules."
          />
        ) : (
          <section className="hf-table-card">
            <div className="hf-table-card-head">
              <div className="hf-table-card-head-left">
                <div
                  className="hf-header-counts"
                  aria-label={t("Technician availability & shifts")}
                >
                  <span className="hf-orange-pill">
                    {t("Technicians: {count}", { count: filteredTechs.length })}
                  </span>
                  <span className="hf-orange-pill">
                    {t("Available: {count}", {
                      count: filteredTechs.filter(
                        (tech) =>
                          (tech.techInfo?.availability || "Available") ===
                          "Available",
                      ).length,
                    })}
                  </span>
                </div>
                <h2>{t("Technician availability & shifts")}</h2>
              </div>
            </div>
            <div className="hf-table-scroll">
              <table className="hf-table">
                <thead>
                  <tr>
                    <th>{t("TECHNICIAN")}</th>
                    <th>{t("SPECIALTY")}</th>
                    <th>{t("SHIFT HOURS")}</th>
                    <th>{t("STATUS")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTechs.map((tech) => (
                    <tr key={tech.id}>
                      <td className="hf-ticket-code">{tech.full_name}</td>
                      <td>{tv(tech.techInfo?.specialty || "General")}</td>
                      <td>
                        {tech.techInfo?.shift_start || "09:00"} -{" "}
                        {tech.techInfo?.shift_end || "17:00"}
                      </td>
                      <td>
                        <StatusBadge
                          value={tech.techInfo?.availability || "Available"}
                        />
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
