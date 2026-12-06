import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { Navbar } from "../../components/Navbar";
import { StatusBadge } from "../../components/StatusBadge";
import { ConfirmModal } from "../../components/ConfirmModal";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
} from "../../components/StateViews";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import {
  createRoom,
  createRoomsBulk,
  deleteRoom,
  fetchHostelStructure,
  formatFriendlyError,
  updateRoom,
} from "../../services/api";

export function ManageRoomsAreas() {
  const { lang, t, tv } = useLanguage();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [buildingId, setBuildingId] = useState("");
  const [floorId, setFloorId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modal, setModal] = useState(null); // { mode: 'add' | 'edit', room_type, room? }
  const [creationMode, setCreationMode] = useState("single"); // 'single' | 'bulk'
  const [modalBuildingId, setModalBuildingId] = useState("");
  const [modalFloorId, setModalFloorId] = useState("");
  const [modalRoomType, setModalRoomType] = useState("Student room");
  const [rName, setRName] = useState("");
  const [rCapacity, setRCapacity] = useState("3");
  const [rStatus, setRStatus] = useState("Active");
  const [bulkQuantity, setBulkQuantity] = useState("15");
  const [bulkPrefix, setBulkPrefix] = useState("Room ");
  const [bulkStartNum, setBulkStartNum] = useState("101");

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const struct = await fetchHostelStructure();
      setBuildings(struct.buildings);
      setFloors(struct.floors);
      setRooms(struct.rooms);

      const bId = buildingId || struct.buildings[0]?.id || "";
      setBuildingId(bId);
      const matchF = struct.floors.filter((f) => f.building_id === bId);
      if (!floorId || !matchF.some((f) => f.id === floorId)) {
        setFloorId(matchF[0]?.id || "");
      }
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [buildingId, floorId]);

  useEffect(() => {
    load();
  }, [load]);

  const visibleFloors = useMemo(
    () => floors.filter((f) => f.building_id === buildingId),
    [floors, buildingId],
  );

  const modalFloors = useMemo(
    () => floors.filter((f) => f.building_id === modalBuildingId),
    [floors, modalBuildingId],
  );

  const visibleLocations = useMemo(
    () =>
      rooms.filter(
        (r) =>
          r.building_id === buildingId && (!floorId || r.floor_id === floorId),
      ),
    [rooms, buildingId, floorId],
  );

  const studentRooms = useMemo(
    () => visibleLocations.filter((r) => r.room_type === "Student room"),
    [visibleLocations],
  );

  const commonAreas = useMemo(
    () => visibleLocations.filter((r) => r.room_type === "Common area"),
    [visibleLocations],
  );

  const activeBuildingName =
    buildings.find((b) => b.id === buildingId)?.name || "Hostel";
  const activeFloorName =
    floors.find((f) => f.id === floorId)?.name || "Selected floor";

  const openAdd = (roomType) => {
    setCreationMode("single");
    setModalBuildingId(buildingId);
    setModalFloorId(floorId);
    setModalRoomType(roomType);
    setRName("");
    setRCapacity(roomType === "Common area" ? "0" : "3");
    setRStatus("Active");
    setBulkQuantity("15");
    setBulkPrefix(roomType === "Common area" ? "Area " : "Room ");

    const existingNums = rooms
      .filter((r) => r.floor_id === floorId)
      .map((r) => {
        const m = r.name.match(/\d+/);
        return m ? parseInt(m[0], 10) : null;
      })
      .filter((n) => n !== null);
    const activeFl = floors.find((f) => f.id === floorId);
    const baseStart = activeFl ? (activeFl.floor_number || 0) * 100 + 1 : 101;
    const nextStart = existingNums.length ? Math.max(...existingNums) + 1 : baseStart;
    setBulkStartNum(String(nextStart));

    setModal({ mode: "add", room_type: roomType });
  };

  const openEdit = (room) => {
    setCreationMode("single");
    setModalBuildingId(room.building_id);
    setModalFloorId(room.floor_id);
    setModalRoomType(room.room_type);
    setRName(room.name);
    setRCapacity(String(room.capacity));
    setRStatus(room.status);
    setModal({ mode: "edit", room_type: room.room_type, room });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const targetB = modalBuildingId || buildingId;
    const targetF = modalFloorId || floorId;
    if (!targetB || !targetF) return;

    setBusy(true);
    setError("");
    try {
      if (modal.mode === "edit" && modal.room) {
        if (!rName.trim()) {
          setBusy(false);
          return;
        }
        await updateRoom(modal.room.id, {
          name: rName.trim(),
          room_type: modalRoomType,
          capacity: Number(rCapacity),
          status: rStatus,
        });
        addToast(t("{name} updated.", { name: rName.trim() }));
      } else if (creationMode === "bulk") {
        const qty = Math.max(1, parseInt(bulkQuantity, 10) || 1);
        const start = parseInt(bulkStartNum, 10) || 1;
        const cap = Math.max(0, parseInt(rCapacity, 10) || 0);
        const prefix = bulkPrefix || "Room ";

        if (qty > 100) {
          throw new Error(t("Please create up to 100 rooms per batch."));
        }

        const existingNames = new Set(
          rooms
            .filter((r) => r.building_id === targetB && r.floor_id === targetF)
            .map((r) => r.name.toLowerCase()),
        );

        const rows = [];
        for (let i = 0; i < qty; i += 1) {
          const roomName = `${prefix}${start + i}`.trim();
          if (existingNames.has(roomName.toLowerCase())) {
            throw new Error(
              t('"{name}" already exists on this floor. Adjust the prefix or starting number.', {
                name: roomName,
              }),
            );
          }
          rows.push({
            building_id: targetB,
            floor_id: targetF,
            name: roomName,
            room_type: modalRoomType,
            capacity: cap,
            status: rStatus,
            map_col: ((i % 5) + 1),
            map_row: (Math.floor(i / 5) + 1),
          });
        }

        await createRoomsBulk(rows);
        addToast(
          t("{count} locations created with capacity {cap} each.", {
            count: rows.length,
            cap,
          }),
        );
      } else {
        if (!rName.trim()) {
          setBusy(false);
          return;
        }
        await createRoom({
          building_id: targetB,
          floor_id: targetF,
          name: rName.trim(),
          room_type: modalRoomType,
          capacity: Number(rCapacity),
          status: rStatus,
        });
        addToast(t("{name} added.", { name: rName.trim() }));
      }

      setModal(null);
      await load();
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError("");
    try {
      await deleteRoom(deleteTarget.id);
      addToast(t("{name} deleted.", { name: deleteTarget.name }));
      setDeleteTarget(null);
      await load();
    } catch (err) {
      const msg = formatFriendlyError(err);
      if (msg.toLowerCase().includes("foreign key") || msg.toLowerCase().includes("violates")) {
        setError(
          t('Cannot delete "{name}" because existing complaints reference it. Edit its status to Maintenance instead.', {
            name: deleteTarget.name,
          }),
        );
      } else {
        setError(msg);
      }
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const renderSummaryHeader = (title, metaText) => (
    <div className="hf-table-card-head">
      <h2>{t(title)}</h2>
      <span className="hf-header-meta">{metaText}</span>
    </div>
  );

  const previewStart = parseInt(bulkStartNum, 10) || 1;
  const previewQty = Math.max(1, parseInt(bulkQuantity, 10) || 1);
  const previewEnd = previewStart + previewQty - 1;
  const totalRoomCapacity = studentRooms.reduce((sum, r) => sum + (r.capacity || 0), 0);

  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace-main">
        <div className="page-header">
          <button
            type="button"
            className="back-link"
            onClick={() => navigate("/admin/buildings")}
          >
            <ChevronLeft size={15} className="hf-rtl-flip" />
            <span>{t("Hostel Setup")}</span>
          </button>
          <p className="eyebrow">{t("adminWorkspace")}</p>
          <h1 className="page-title">{t("Manage Rooms & Common Areas")}</h1>
        </div>

        <div className="hf-tabs">
          <button
            type="button"
            className="hf-tab"
            onClick={() => navigate("/admin/buildings")}
          >
            {t("Buildings & Floors")}
          </button>
          <button type="button" className="hf-tab active">
            {t("Rooms & Areas")}
          </button>
        </div>

        <div
          className="row-between"
          style={{ marginBottom: "1.25rem", alignItems: "flex-end" }}
        >
          <div className="grid-2" style={{ flex: 1, minWidth: "18rem" }}>
            <div className="hf-field">
              <label className="hf-label" htmlFor="rm-building">
                {t("Building")}
              </label>
              <select
                id="rm-building"
                className="hf-select"
                value={buildingId}
                onChange={(e) => {
                  const nextB = e.target.value;
                  setBuildingId(nextB);
                  const nextF =
                    floors.find((f) => f.building_id === nextB)?.id || "";
                  setFloorId(nextF);
                }}
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="hf-field">
              <label className="hf-label" htmlFor="rm-floor">
                {t("Floor")}
              </label>
              <select
                id="rm-floor"
                className="hf-select"
                value={floorId}
                onChange={(e) => setFloorId(e.target.value)}
              >
                {visibleFloors.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="row-wrap">
            <button
              type="button"
              className="hf-btn hf-btn-primary hf-btn-sm"
              disabled={!floorId}
              onClick={() => openAdd("Student room")}
            >
              {t("+ Add room")}
            </button>
            <button
              type="button"
              className="hf-btn hf-btn-secondary hf-btn-sm"
              disabled={!floorId}
              onClick={() => openAdd("Common area")}
            >
              {t("+ Common area")}
            </button>
          </div>
        </div>

        <ErrorBanner message={error} onRetry={load} />

        {loading ? (
          <LoadingState rows={4} />
        ) : visibleLocations.length === 0 ? (
          <EmptyState
            title="No rooms or areas on this floor"
            description="Add student rooms (single or multiple) or common areas for this floor."
          />
        ) : (
          <div className="stack-lg">
            {/* Student Rooms Table */}
            <section className="hf-table-card">
              {renderSummaryHeader(
                "Student Rooms",
                lang === "ur"
                  ? t("{building} . {floor} - {count} rooms ({beds} total beds)", {
                      building: activeBuildingName,
                      floor: activeFloorName,
                      count: studentRooms.length,
                      beds: totalRoomCapacity,
                    })
                  : `${activeBuildingName} . ${activeFloorName} - ${studentRooms.length} room${studentRooms.length === 1 ? "" : "s"} (${totalRoomCapacity} total beds)`,
              )}
              {studentRooms.length === 0 ? (
                <div style={{ padding: "1.5rem", backgroundColor: "var(--bg-table-row)", textAlign: "center", color: "var(--text-secondary)" }}>
                  {t("No student rooms on this floor yet. Use + Add room above.")}
                </div>
              ) : (
                <div className="hf-table-scroll">
                  <table className="hf-table">
                    <thead>
                      <tr>
                        <th>{t("LOCATION")}</th>
                        <th>{t("TYPE")}</th>
                        <th>{t("CAPACITY")}</th>
                        <th>{t("STATUS")}</th>
                        <th>{t("ACTION")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentRooms.map((rm) => (
                        <tr key={rm.id}>
                          <td className="hf-ticket-code">{rm.name}</td>
                          <td>{tv(rm.room_type)}</td>
                          <td>{rm.capacity > 0 ? rm.capacity : "-"}</td>
                          <td>
                            <StatusBadge value={rm.status} />
                          </td>
                          <td>
                            <div className="row-wrap" style={{ justifyContent: "center" }}>
                              <button
                                type="button"
                                className="hf-btn hf-btn-secondary hf-btn-sm"
                                onClick={() => openEdit(rm)}
                              >
                                {t("Edit")}
                              </button>
                              <button
                                type="button"
                                className="hf-btn hf-btn-secondary hf-btn-sm"
                                onClick={() => setDeleteTarget(rm)}
                              >
                                {t("Delete")}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Common Areas Table */}
            <section className="hf-table-card">
              {renderSummaryHeader(
                "Common Areas",
                lang === "ur"
                  ? t("{building} . {floor} - {count} common areas", {
                      building: activeBuildingName,
                      floor: activeFloorName,
                      count: commonAreas.length,
                    })
                  : `${activeBuildingName} . ${activeFloorName} - ${commonAreas.length} common area${commonAreas.length === 1 ? "" : "s"}`,
              )}
              {commonAreas.length === 0 ? (
                <div style={{ padding: "1.5rem", backgroundColor: "var(--bg-table-row)", textAlign: "center", color: "var(--text-secondary)" }}>
                  {t("No common areas on this floor yet. Use + Common area above.")}
                </div>
              ) : (
                <div className="hf-table-scroll">
                  <table className="hf-table">
                    <thead>
                      <tr>
                        <th>{t("LOCATION")}</th>
                        <th>{t("TYPE")}</th>
                        <th>{t("CAPACITY")}</th>
                        <th>{t("STATUS")}</th>
                        <th>{t("ACTION")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {commonAreas.map((rm) => (
                        <tr key={rm.id}>
                          <td className="hf-ticket-code">{rm.name}</td>
                          <td>{tv(rm.room_type)}</td>
                          <td>{rm.capacity > 0 ? rm.capacity : "-"}</td>
                          <td>
                            <StatusBadge value={rm.status} />
                          </td>
                          <td>
                            <div className="row-wrap" style={{ justifyContent: "center" }}>
                              <button
                                type="button"
                                className="hf-btn hf-btn-secondary hf-btn-sm"
                                onClick={() => openEdit(rm)}
                              >
                                {t("Edit")}
                              </button>
                              <button
                                type="button"
                                className="hf-btn hf-btn-secondary hf-btn-sm"
                                onClick={() => setDeleteTarget(rm)}
                              >
                                {t("Delete")}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {modal && (
        <div className="hf-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hf-modal">
            <h3 className="hf-modal-title">
              {modal.mode === "edit"
                ? t("Edit {name}", { name: modal.room?.name })
                : creationMode === "bulk"
                  ? t("Add Multiple Rooms")
                  : t(`Add ${modalRoomType}`)}
            </h3>
            <form onSubmit={handleSave} className="stack-md">
              {modal.mode === "add" && (
                <div className="hf-field">
                  <span className="hf-label">{t("Creation Mode")}</span>
                  <div className="hf-mode-switch" role="tablist" aria-label={t("Creation Mode")}>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={creationMode === "single"}
                      className={`hf-mode-btn ${creationMode === "single" ? "active" : ""}`}
                      onClick={() => setCreationMode("single")}
                    >
                      {t("Single Room")}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={creationMode === "bulk"}
                      className={`hf-mode-btn ${creationMode === "bulk" ? "active" : ""}`}
                      onClick={() => setCreationMode("bulk")}
                    >
                      {t("Multiple Rooms")}
                    </button>
                  </div>
                </div>
              )}

              {/* Shared Location & Type Fields */}
              <div className="grid-2">
                <div className="hf-field">
                  <label className="hf-label" htmlFor="md-building">
                    {t("Building")}
                  </label>
                  <select
                    id="md-building"
                    className="hf-select"
                    value={modalBuildingId}
                    disabled={modal.mode === "edit"}
                    onChange={(e) => {
                      const nextB = e.target.value;
                      setModalBuildingId(nextB);
                      const nextF = floors.find((f) => f.building_id === nextB)?.id || "";
                      setModalFloorId(nextF);
                    }}
                  >
                    {buildings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="hf-field">
                  <label className="hf-label" htmlFor="md-floor">
                    {t("Floor")}
                  </label>
                  <select
                    id="md-floor"
                    className="hf-select"
                    value={modalFloorId}
                    disabled={modal.mode === "edit"}
                    onChange={(e) => setModalFloorId(e.target.value)}
                  >
                    {modalFloors.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="hf-field">
                <label className="hf-label" htmlFor="md-type">
                  {t("Room Type")}
                </label>
                <select
                  id="md-type"
                  className="hf-select"
                  value={modalRoomType}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setModalRoomType(nextType);
                    if (modal.mode === "add") {
                      setBulkPrefix(nextType === "Common area" ? "Area " : "Room ");
                    }
                  }}
                >
                  <option value="Student room">{tv("Student room")}</option>
                  <option value="Common area">{tv("Common area")}</option>
                </select>
              </div>

              {creationMode === "single" || modal.mode === "edit" ? (
                <div className="hf-field">
                  <label className="hf-label" htmlFor="rm-name">
                    {t("Name")}
                  </label>
                  <input
                    id="rm-name"
                    className="hf-input"
                    placeholder={
                      modalRoomType === "Common area"
                        ? "Study lounge"
                        : "Room 104"
                    }
                    value={rName}
                    onChange={(e) => setRName(e.target.value)}
                    required
                  />
                </div>
              ) : (
                <>
                  <div className="grid-3" style={{ gap: "0.75rem" }}>
                    <div className="hf-field">
                      <label className="hf-label" htmlFor="rm-qty">
                        {t("Quantity")}
                      </label>
                      <input
                        id="rm-qty"
                        type="number"
                        min="1"
                        max="100"
                        className="hf-input"
                        value={bulkQuantity}
                        onChange={(e) => setBulkQuantity(e.target.value)}
                        required
                      />
                    </div>
                    <div className="hf-field">
                      <label className="hf-label" htmlFor="rm-prefix">
                        {t("Prefix")}
                      </label>
                      <input
                        id="rm-prefix"
                        className="hf-input"
                        placeholder="Room "
                        value={bulkPrefix}
                        onChange={(e) => setBulkPrefix(e.target.value)}
                        required
                      />
                    </div>
                    <div className="hf-field">
                      <label className="hf-label" htmlFor="rm-start">
                        {t("Start No.")}
                      </label>
                      <input
                        id="rm-start"
                        type="number"
                        min="1"
                        className="hf-input"
                        value={bulkStartNum}
                        onChange={(e) => setBulkStartNum(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div
                    style={{
                      padding: "0.6rem 0.85rem",
                      borderRadius: "8px",
                      backgroundColor: "var(--bg-input)",
                      border: "1px solid var(--border-card)",
                      fontSize: "0.8125rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {t(
                      "Will insert {qty} independent records: {from} through {to} (Capacity: {cap} each)",
                      {
                        qty: previewQty,
                        from: `${bulkPrefix}${previewStart}`,
                        to: `${bulkPrefix}${previewEnd}`,
                        cap: Number(rCapacity) || 0,
                      },
                    )}
                  </div>
                </>
              )}

              <div className="grid-2">
                <div className="hf-field">
                  <label className="hf-label" htmlFor="rm-cap">
                    {t("Capacity")}
                  </label>
                  <input
                    id="rm-cap"
                    type="number"
                    min="0"
                    className="hf-input"
                    value={rCapacity}
                    onChange={(e) => setRCapacity(e.target.value)}
                    required
                  />
                </div>
                <div className="hf-field">
                  <label className="hf-label" htmlFor="rm-status">
                    {t("Status")}
                  </label>
                  <select
                    id="rm-status"
                    className="hf-select"
                    value={rStatus}
                    onChange={(e) => setRStatus(e.target.value)}
                  >
                    <option value="Active">{tv("Active")}</option>
                    <option value="Maintenance">{tv("Maintenance")}</option>
                  </select>
                </div>
              </div>
              <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="hf-btn hf-btn-secondary hf-btn-sm"
                  onClick={() => setModal(null)}
                >
                  {t("Cancel")}
                </button>
                <button
                  type="submit"
                  className="hf-btn hf-btn-primary hf-btn-sm"
                  disabled={busy}
                >
                  {busy
                    ? t("Saving...")
                    : modal.mode === "edit"
                      ? t("Save location")
                      : creationMode === "bulk"
                        ? t("Create {count} rooms", { count: previewQty })
                        : t("Save location")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={t("Delete {name}?", { name: deleteTarget?.name })}
        message={t(
          'This will permanently remove "{name}" from this floor. Any students allocated to it will become unassigned.',
          { name: deleteTarget?.name },
        )}
        confirmLabel="Delete location"
        danger
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
