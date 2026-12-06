import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  AlertCircle,
  FileText,
  HelpCircle,
  Wrench,
  Calendar,
  Inbox,
  BarChart2,
  Building2,
  BedDouble,
  Users,
  Bell,
  ArrowUpRight,
  Menu,
  X,
  WifiOff,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "../context/AuthContext";
import { useOffline } from "../context/OfflineContext";
import { useLanguage } from "../context/LanguageContext";

const ROLE_NAV = {
  student: [
    { to: "/student", label: "Dashboard", icon: LayoutDashboard, end: true, match: ["/student"] },
    { to: "/student/report", label: "Report Complaint", icon: AlertCircle, match: ["/student/report"] },
    { to: "/student/complaints", label: "My Complaints", icon: FileText, match: ["/student/complaints"] },
    { to: "/student/help-desk", label: "Help Desk", icon: HelpCircle, match: ["/student/help-desk"] },
  ],
  technician: [
    { to: "/technician", label: "Dashboard", icon: LayoutDashboard, end: true, match: ["/technician"] },
    { to: "/technician/jobs", label: "My Jobs", icon: Wrench, match: ["/technician/jobs"] },
    { to: "/technician/availability", label: "Availability", icon: Calendar, match: ["/technician/availability"] },
  ],
  warden: [
    { to: "/warden", label: "Dashboard", icon: LayoutDashboard, end: true, match: ["/warden"] },
    {
      to: "/warden/queue",
      label: "Complaint Queue",
      icon: Inbox,
      match: ["/warden/queue", "/warden/complaints"],
    },
    { to: "/warden/monitoring", label: "Monitoring", icon: BarChart2, match: ["/warden/monitoring"] },
  ],
  admin: [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true, match: ["/admin"] },
    {
      to: "/admin/buildings",
      label: "Hostel Setup",
      icon: Building2,
      match: ["/admin/buildings", "/admin/rooms"],
    },
    { to: "/admin/occupancy", label: "Occupancy", icon: BedDouble, match: ["/admin/occupancy"] },
    { to: "/admin/users", label: "Users", icon: Users, match: ["/admin/users"] },
    { to: "/admin/technicians", label: "Technicians", icon: Wrench, match: ["/admin/technicians"] },
  ],
};

function isNavItemActive(item, pathname) {
  if (item.end) {
    return pathname === item.to;
  }
  const patterns = item.match || [item.to];
  return patterns.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function Navbar({ variant = "workspace" }) {
  const { profile, unreadCount } = useAuth();
  const { isOnline, queue } = useOffline();
  const { t, tv } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const role = profile?.role || "student";
  const navLinks = ROLE_NAV[role] || ROLE_NAV.student;
  const initials = profile?.avatar_initials || "HF";

  return (
    <>
      <header className="hf-navbar">
        <div className="hf-navbar-inner">
          <div
            style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}
          >
            <button
              type="button"
              className="hf-mobile-menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={t("Toggle navigation menu")}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            <NavLink
              to={variant === "public" ? "/" : `/${role}`}
              aria-label={t("HostelFix Home")}
            >
              <img
                src="/images/hostelfix-logo.png"
                alt="HostelFix"
                className="hf-logo-sm"
              />
            </NavLink>
          </div>

          {variant === "public" ? (
            <nav
              className={`hf-nav-links ${menuOpen ? "open" : ""}`}
              aria-label={t("Public navigation")}
            >
              <a
                href="#top"
                className="hf-nav-item"
                onClick={() => setMenuOpen(false)}
              >
                {t("Home")}
              </a>
              <a
                href="#how-it-works"
                className="hf-nav-item"
                onClick={() => setMenuOpen(false)}
              >
                {t("How it works")}
              </a>
              <a
                href="#services"
                className="hf-nav-item"
                onClick={() => setMenuOpen(false)}
              >
                {t("Services")}
              </a>
              <a
                href="#support"
                className="hf-nav-item"
                onClick={() => setMenuOpen(false)}
              >
                {t("Support")}
              </a>
            </nav>
          ) : (
            <nav
              className={`hf-nav-links ${menuOpen ? "open" : ""}`}
              aria-label={t("Workspace navigation")}
            >
              {navLinks.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(item, location.pathname);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={() => `hf-nav-item ${active ? "active" : ""}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon size={15} />
                    <span>{t(item.label)}</span>
                  </NavLink>
                );
              })}
            </nav>
          )}

          <div className="hf-nav-actions">
            {variant === "public" ? (
              <>
                <ThemeToggle />
                <button
                  type="button"
                  className="hf-btn hf-btn-primary hf-btn-sm"
                  onClick={() => navigate("/login")}
                >
                  <span>{t("Log in")}</span>
                  <ArrowUpRight size={15} />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={`hf-bell-btn ${location.pathname === "/notifications" ? "active" : ""}`}
                  onClick={() => navigate("/notifications")}
                  aria-label={
                    unreadCount > 0
                      ? t("Notifications ({count} unread)", { count: unreadCount })
                      : t("notifications")
                  }
                  title={t("notifications")}
                >
                  <Bell size={18} />
                  {unreadCount > 0 && <span className="hf-bell-dot" />}
                </button>

                <button
                  type="button"
                  className="hf-avatar-btn"
                  onClick={() => navigate("/profile")}
                  aria-label={t("Profile and Settings")}
                  title={`${profile?.full_name || t("Account")} (${tv(role)})`}
                >
                  {initials}
                </button>

                <ThemeToggle />
              </>
            )}
          </div>
        </div>
      </header>

      {(!isOnline || queue.length > 0) && (
        <div className="hf-offline-banner" role="status">
          <WifiOff size={15} />
          <span>
            {!isOnline
              ? t("offlineNotice")
              : t("{count} queued update(s) syncing with server...", { count: queue.length })}
          </span>
        </div>
      )}
    </>
  );
}
