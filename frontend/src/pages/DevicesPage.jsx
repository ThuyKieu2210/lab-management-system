import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import API from "../api/api";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";

const STATUS_BADGE = {
  working: "badge-green",
  broken: "badge-red",
  maintenance: "badge-peach",
};
const STATUS_LABEL = {
  working: "Hoạt động",
  broken: "Hỏng",
  maintenance: "Bảo trì",
};

function DeviceModal({ device, rooms, devices, onClose, onSave }) {
  const toast = useToast();
  const isEdit = !!device?.id;
  const [form, setForm] = useState(() => {
    let suggestedIp = "";
    let suggestedMac = "";

    if (!isEdit) {
      const hex = () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase();
      suggestedMac = `02:${hex()}:${hex()}:${hex()}:${hex()}:${hex()}`;
    }

    return {
      name: device?.name || "",
      device_type: device?.device_type || "Computer",
      room_id: device?.room_id || device?.room?.id || (rooms?.[0]?.id || ""),
      status: device?.status || "working",
      description: device?.description || "",
      ip_address: device?.ip_address || suggestedIp,
      mac_address: device?.mac_address || suggestedMac,
    };
  });

  // Calculate IP statically when room changes
  useEffect(() => {
    if (!isEdit && form.room_id) {
       const selectedRoom = rooms.find(r => r.id == form.room_id);
       let prefix = "192.168.1."; // Default fallback
       if (selectedRoom && selectedRoom.subnet) {
           const parts = selectedRoom.subnet.split(/[\.\/]/);
           if (parts.length >= 3) {
               prefix = `${parts[0]}.${parts[1]}.${parts[2]}.`;
           }
       }
       
       const ips = (devices || []).map((d) => d.ip_address).filter(Boolean);
       let max = 99;
       ips.forEach((ip) => {
         const p = ip.split(".");
         if (p.length === 4) {
           const cPrefix = `${p[0]}.${p[1]}.${p[2]}.`;
           const last = parseInt(p[3], 10);
           if (cPrefix === prefix && !isNaN(last) && last > max) {
             max = last;
           }
         }
       });
       
       const suggestedIp = `${prefix}${max + 1 < 255 ? max + 1 : 100}`;
       setForm(prev => ({ ...prev, ip_address: suggestedIp }));
    }
  }, [form.room_id, isEdit, rooms, devices]);

  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    if (!form.name) {
      toast.error("Vui lòng nhập tên thiết bị");
      return;
    }
    setLoading(true);
    try {
      if (isEdit) await API.put(`/devices/${device.id}`, form);
      else await API.post("/devices", form);
      toast.success(
        isEdit ? "Cập nhật thiết bị thành công!" : "Thêm thiết bị thành công!",
      );
      onSave();
    } catch (e) {
      toast.error(e.response?.data?.message || "Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">
            {isEdit ? "✏️ Sửa thiết bị" : "💻 Thêm thiết bị mới"}
          </div>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="form-group">
          <label className="form-label">Tên thiết bị *</label>
          <input
            className="form-input"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="VD: PC-01"
          />
        </div>
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
        >
          <div className="form-group">
            <label className="form-label">Loại thiết bị</label>
            <input
              className="form-input"
              value={form.device_type}
              onChange={(e) => set("device_type", e.target.value)}
              placeholder="VD: Computer"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Trạng thái</label>
            <select
              className="form-select"
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
            >
              <option value="working">Hoạt động</option>
              <option value="maintenance">Bảo trì</option>
              <option value="broken">Hỏng</option>
            </select>
          </div>
        </div>
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
        >
          <div className="form-group">
            <label className="form-label">Địa chỉ IP (Tĩnh)</label>
            <input
              className="form-input"
              value={form.ip_address}
              onChange={(e) => set("ip_address", e.target.value)}
              placeholder="VD: 192.168.1.100"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Địa chỉ MAC</label>
            <input
              className="form-input"
              value={form.mac_address}
              onChange={(e) => set("mac_address", e.target.value)}
              placeholder="VD: AC:DF:11:22:33:44"
            />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Phòng</label>
          <select
            className="form-select"
            value={form.room_id}
            onChange={(e) => set("room_id", e.target.value)}
          >
            <option value="">-- Chọn phòng --</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button className="btn btn-primary" onClick={save} disabled={loading}>
            {loading ? (
              <span className="spinner spinner-sm" />
            ) : isEdit ? (
              "💾 Lưu"
            ) : (
              "➕ Thêm thiết bị"
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function DevicesPage() {
  const toast = useToast();
  const { isAdmin } = useAuth();
  const [devices, setDevices] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterRoom, setFilterRoom] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [modal, setModal] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [d, r] = await Promise.all([
        API.get("/devices"),
        API.get("/rooms"),
      ]);
      setDevices(d.data?.devices || d.data || []);
      setRooms(r.data?.rooms || r.data || []);
    } catch {
      toast.error("Không thể tải dữ liệu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const del = async (d) => {
    if (!confirm(`Xóa thiết bị "${d.name}"?`)) return;
    try {
      await API.delete(`/devices/${d.id}`);
      toast.success("Đã xóa thiết bị");
      load();
    } catch {
      toast.error("Không thể xóa thiết bị");
    }
  };

  const filtered = devices.filter(
    (d) =>
      d.name?.toLowerCase().includes(search.toLowerCase()) &&
      (!filterRoom ||
        String(d.room?.id) === String(filterRoom) ||
        String(d.room_id) === String(filterRoom)) &&
      (!filterStatus || d.status === filterStatus),
  );

  // Đếm theo trạng thái
  const counts = filtered.reduce((acc, d) => {
    acc[d.status] = (acc[d.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <>
      <div className="page-header">
        <div className="page-title">
          <span>💻</span> Quản lý thiết bị
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div className="search-bar">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              placeholder="Tìm thiết bị..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {/* Filter theo phòng */}
          <select
            className="form-select"
            style={{ width: "auto", padding: "9px 36px 9px 12px" }}
            value={filterRoom}
            onChange={(e) => setFilterRoom(e.target.value)}
          >
            <option value="">Tất cả phòng</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          {/* Filter theo trạng thái */}
          <select
            className="form-select"
            style={{ width: "auto", padding: "9px 36px 9px 12px" }}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="working">Hoạt động</option>
            <option value="maintenance">Bảo trì</option>
            <option value="broken">Hỏng</option>
          </select>
          {isAdmin() && (
            <button className="btn btn-primary" onClick={() => setModal("add")}>
              + Thêm thiết bị
            </button>
          )}
        </div>
      </div>

      {/* Summary badges */}
      <div
        style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}
      >
        {[
          {
            status: "working",
            label: "Hoạt động",
            color: "#1e8a50",
            bg: "#edfaf2",
          },
          {
            status: "maintenance",
            label: "Bảo trì",
            color: "#c06030",
            bg: "var(--peach-light)",
          },
          { status: "broken", label: "Hỏng", color: "#c0203a", bg: "#fdeef0" },
        ].map(({ status, label, color, bg }) => (
          <div
            key={status}
            style={{
              background: "white",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
              padding: "10px 18px",
              display: "flex",
              alignItems: "center",
              gap: 10,
              boxShadow: "var(--shadow-sm)",
              cursor: "pointer",
            }}
            onClick={() =>
              setFilterStatus(filterStatus === status ? "" : status)
            }
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: color,
              }}
            />
            <span
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: ".88rem",
                color: "var(--text-h)",
              }}
            >
              {counts[status] || 0}
            </span>
            <span style={{ fontSize: ".83rem", color: "var(--text-muted)" }}>
              {label}
            </span>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div
            style={{ display: "flex", justifyContent: "center", padding: 40 }}
          >
            <div className="spinner" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <span style={{ fontSize: "3rem" }}>💻</span>
            <p>Không có thiết bị nào</p>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Tên thiết bị</th>
                <th>Loại</th>
                <th>Phòng</th>
                <th>Trạng thái</th>
                {isAdmin() && <th style={{ textAlign: "right" }}>Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => (
                <tr key={d.id || d._id}>
                  <td>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 10,
                          background: "var(--blue-light)",
                          color: "#3a7ab8",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "1rem",
                        }}
                      >
                        💻
                      </div>
                      <span style={{ fontWeight: 600, color: "var(--text-h)" }}>
                        {d.name}
                      </span>
                    </div>
                  </td>
                  <td
                    style={{ color: "var(--text-muted)", fontSize: ".85rem" }}
                  >
                    {d.device_type || "—"}
                  </td>
                  <td>
                    {d.room ? (
                      <span className="badge badge-violet">{d.room.name}</span>
                    ) : (
                      <span style={{ color: "var(--text-muted)" }}>—</span>
                    )}
                  </td>
                  <td>
                    <span
                      className={`badge ${STATUS_BADGE[d.status] || "badge-gray"}`}
                    >
                      {STATUS_LABEL[d.status] || d.status}
                    </span>
                  </td>
                  {isAdmin() && (
                    <td>
                      <div
                        style={{
                          display: "flex",
                          gap: 6,
                          justifyContent: "flex-end",
                        }}
                      >
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setModal(d)}
                        >
                          ✏️ Sửa
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => del(d)}
                        >
                          🗑 Xóa
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <DeviceModal
          device={modal === "add" ? null : modal}
          rooms={rooms}
          devices={devices}
          onClose={() => setModal(null)}
          onSave={() => {
            setModal(null);
            load();
          }}
        />
      )}
    </>
  );
}
