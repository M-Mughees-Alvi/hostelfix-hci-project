import { useEffect, useRef } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { LanguageProvider, useLanguage } from "./context/LanguageContext";
import { ToastProvider } from "./context/ToastContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { OfflineProvider } from "./context/OfflineContext";
import { ProtectedRoute } from "./components/ProtectedRoute";

import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { ProfilePage } from "./pages/ProfilePage";

import { StudentDashboard } from "./pages/student/StudentDashboard";
import { ReportComplaint } from "./pages/student/ReportComplaint";
import { MyComplaints } from "./pages/student/MyComplaints";
import { ComplaintTracker } from "./pages/student/ComplaintTracker";
import { ResolutionFeedback } from "./pages/student/ResolutionFeedback";
import { HelpDesk } from "./pages/student/HelpDesk";

import { TechnicianDashboard } from "./pages/technician/TechnicianDashboard";
import { JobDetails } from "./pages/technician/JobDetails";
import { RepairCompletion } from "./pages/technician/RepairCompletion";
import { MyAvailability } from "./pages/technician/MyAvailability";

import { WardenDashboard } from "./pages/warden/WardenDashboard";
import { ComplaintQueue } from "./pages/warden/ComplaintQueue";
import { WardenComplaintDetails } from "./pages/warden/WardenComplaintDetails";
import { TechnicianAssignment } from "./pages/warden/TechnicianAssignment";
import { MonitoringAnalytics } from "./pages/warden/MonitoringAnalytics";

import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { ManageBuildingsFloors } from "./pages/admin/ManageBuildingsFloors";
import { ManageRoomsAreas } from "./pages/admin/ManageRoomsAreas";
import { RoomOccupancy } from "./pages/admin/RoomOccupancy";
import { ManageUsersRoles } from "./pages/admin/ManageUsersRoles";
import { TechnicianProfiles } from "./pages/admin/TechnicianProfiles";

function ProfileLanguageSync() {
  const { profile } = useAuth();
  const { setLang } = useLanguage();
  const syncedUserId = useRef(null);

  useEffect(() => {
    if (profile?.id && syncedUserId.current !== profile.id) {
      syncedUserId.current = profile.id;
      if (profile.language_pref === "en" || profile.language_pref === "ur") {
        setLang(profile.language_pref);
      }
    } else if (!profile?.id) {
      syncedUserId.current = null;
    }
  }, [profile?.id, profile?.language_pref, setLang]);

  return null;
}

export function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <ProfileLanguageSync />
            <OfflineProvider>
              <BrowserRouter>
                <Routes>
                  {/* Public & Auth */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/login" element={<LoginPage />} />

                  {/* Shared Workspace */}
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute
                        allowedRoles={[
                          "student",
                          "technician",
                          "warden",
                          "admin",
                        ]}
                      >
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute
                        allowedRoles={[
                          "student",
                          "technician",
                          "warden",
                          "admin",
                        ]}
                      >
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Student Workspace */}
                  <Route
                    path="/student"
                    element={
                      <ProtectedRoute allowedRoles={["student"]}>
                        <StudentDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/report"
                    element={
                      <ProtectedRoute allowedRoles={["student"]}>
                        <ReportComplaint />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/complaints"
                    element={
                      <ProtectedRoute allowedRoles={["student"]}>
                        <MyComplaints />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/complaints/:id"
                    element={
                      <ProtectedRoute allowedRoles={["student"]}>
                        <ComplaintTracker />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/complaints/:id/feedback"
                    element={
                      <ProtectedRoute allowedRoles={["student"]}>
                        <ResolutionFeedback />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/help-desk"
                    element={
                      <ProtectedRoute allowedRoles={["student"]}>
                        <HelpDesk />
                      </ProtectedRoute>
                    }
                  />

                  {/* Technician Workspace */}
                  <Route
                    path="/technician"
                    element={
                      <ProtectedRoute allowedRoles={["technician"]}>
                        <TechnicianDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/technician/jobs"
                    element={
                      <ProtectedRoute allowedRoles={["technician"]}>
                        <TechnicianDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/technician/jobs/:id"
                    element={
                      <ProtectedRoute allowedRoles={["technician"]}>
                        <JobDetails />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/technician/jobs/:id/complete"
                    element={
                      <ProtectedRoute allowedRoles={["technician"]}>
                        <RepairCompletion />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/technician/availability"
                    element={
                      <ProtectedRoute allowedRoles={["technician"]}>
                        <MyAvailability />
                      </ProtectedRoute>
                    }
                  />

                  {/* Warden Workspace */}
                  <Route
                    path="/warden"
                    element={
                      <ProtectedRoute allowedRoles={["warden"]}>
                        <WardenDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/warden/queue"
                    element={
                      <ProtectedRoute allowedRoles={["warden"]}>
                        <ComplaintQueue />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/warden/complaints/:id"
                    element={
                      <ProtectedRoute allowedRoles={["warden", "admin"]}>
                        <WardenComplaintDetails />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/warden/complaints/:id/assign"
                    element={
                      <ProtectedRoute allowedRoles={["warden", "admin"]}>
                        <TechnicianAssignment />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/warden/monitoring"
                    element={
                      <ProtectedRoute allowedRoles={["warden"]}>
                        <MonitoringAnalytics />
                      </ProtectedRoute>
                    }
                  />

                  {/* Administrator Workspace */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/buildings"
                    element={
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <ManageBuildingsFloors />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/rooms"
                    element={
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <ManageRoomsAreas />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/occupancy"
                    element={
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <RoomOccupancy />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/users"
                    element={
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <ManageUsersRoles />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/technicians"
                    element={
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <TechnicianProfiles />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
            </OfflineProvider>
          </AuthProvider>
        </ToastProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
