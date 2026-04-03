import { useState, useEffect } from "react";
import API from "../api/api";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";

const STATUS_BADGE = {
  pending: "badge-peach",
  resolved: "badge-green",
  processing: "badge-blue",
};
const STATUS_LABEL = {
  pending: "Chờ xử lý",
  resolved: "Đã sửa",
  processing: "Đang xử lý",
};

const rpStyles = `
  .report-layout { display: grid; grid-template-columns: 380px 1fr; gap: 20px; align-items: start; }
  @media (max-width: 960px) { .report-layout { grid-template-columns: 1fr; } }
  .report-form-card { background: white; border-radius: var(--radius-lg); border: 1px solid var(--border); padding: 28px; box-shadow: var(--shadow-sm); position: sticky; top: 20px; }
  .report-form-title { font-family: var(--font-display); font-size: 1rem; font-weight: 800; color: var(--text-h); margin-bottom: 20px; display:flex; align-items:center; gap:8px; }
  .step-badge { display:inline-flex; align-items:center; justify-content:center; width:22px; height:22px; border-radius:50%; background:var(--violet); color:white; font-size:.72rem; font-weight:800; flex-shrink:0; }
  .step-label { font-size:.78rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; letter-spacing:.4px; display:flex; align-items:center; gap:6px; margin-bottom:6px; }
  .device-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:16px; }
  .device-option { padding:10px 12px; border:1.5px solid var(--border); border-radius:var(--radius-sm); cursor:pointer; transition:all .15s; font-family:var(--font-display); font-size:.83rem; font-weight:600; color:var(--text-b); background:var(--bg); text-align:left; }
  .device-option:hover { border-color:var(--violet); background:var(--violet-light); color:var(--violet); }
  .device-option.selected { border-color:var(--violet); background:var(--violet-light); color:var(--violet); }
  .device-option-type { font-size:.72rem; font-weight:500; margin-top:3px; color:var(--text-muted); }
`;

function ReportForm({ onSuccess }) {
  const toast = useToast();
  const [rooms, setRooms] = useState([]);
  const [devices, setDevices] = useState([]);
  const [form, setForm] = useState({
    room_id: "",
    device_id: "",
    description: "",
  });
  const [loading, setLoading] = useState(false);
  const [loadingDevices, setLoadingDevices] = useState(false);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    API.get("/rooms")
      .then((r) => setRooms(r.data?.rooms || r.data || []))
      .catch(() => {});
      
    // Tự động nhận diện thiết bị qua IP
    API.get("/devices/my-device").then(async (r) => {
      if (r.data?.device) {
        const d = r.data.device;
        set("room_id", d.room_id);
        set("description", ""); // clear logic
        try {
          const res = await API.get("/devices");
          const all = res.data?.devices || res.data || [];
          const inRoom = all.filter(x => (String(x.room_id) === String(d.room_id) || String(x.room?.id) === String(d.room_id)) && x.status === "working");
          setDevices(inRoom);
          setForm(p => ({ ...p, room_id: d.room_id, device_id: d.id }));
          toast.success(`Nhận diện bạn đang ngồi tại: ${d.name}`);
        } catch {}
      }
    }).catch(()=>{});
  }, []);

  const handleRoomChange = async (roomId) => {
    set("room_id", roomId);
    set("device_id", "");
    setDevices([]);
    if (!roomId) return;

    setLoadingDevices(true);
    try {
      const res = await API.get("/devices");
      const all = res.data?.devices || res.data || [];
      // Chỉ hiện thiết bị working trong phòng được chọn
      const inRoom = all.filter(
        (d) =>
          (String(d.room_id) === String(roomId) ||
            String(d.room?.id) === String(roomId)) &&
          d.status === "working",
      );
      setDevices(inRoom);
    } catch {
      toast.error("Không thể tải thiết bị");
    } finally {
      setLoadingDevices(false);
    }
  };

  const submit = async () => {
    if (!form.room_id) {
      toast.error("Vui lòng chọn phòng");
      return;
    }
    if (!form.device_id) {
      toast.error("Vui lòng chọn thiết bị");
      return;
    }
    if (!form.description) {
      toast.error("Vui lòng mô tả lỗi");
      return;
    }
    setLoading(true);
    try {
      await API.post("/reports", {
        device_id: form.device_id,
        description: form.description,
      });
      toast.success("Đã gửi báo lỗi! Admin sẽ xử lý sớm nhất.");
      setForm({ room_id: "", device_id: "", description: "" });
      setDevices([]);
      onSuccess();
    } catch (e) {
      toast.error(e.response?.data?.message || "Không thể gửi báo lỗi");
    } finally {
      setLoading(false);
    }
  };

  const selectedDevice = devices.find(
    (d) => String(d.id) === String(form.device_id),
  );

  return (
    <div className="report-form-card">
      <div className="report-form-title">🔔 Báo lỗi thiết bị</div>

      {/* Bước 1: Chọn phòng */}
      <div className="form-group">
        <div className="step-label">
          <span className="step-badge">1</span> Chọn phòng bạn đang ở
        </div>
        <select
          className="form-select"
          value={form.room_id}
          onChange={(e) => handleRoomChange(e.target.value)}
        >
          <option value="">-- Chọn phòng --</option>
          {rooms
            .filter((r) => r.status === "available")
            .map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} {r.location ? `(${r.location})` : ""}
              </option>
            ))}
        </select>
      </div>

      {/* Bước 2: Chọn thiết bị */}
      {form.room_id && (
        <div className="form-group">
          <div className="step-label">
            <span className="step-badge">2</span> Chọn thiết bị bị lỗi
          </div>
          {loadingDevices ? (
            <div
              style={{ display: "flex", justifyContent: "center", padding: 16 }}
            >
              <div className="spinner spinner-sm" />
            </div>
          ) : devices.length === 0 ? (
            <div
              style={{
                padding: "14px",
                borderRadius: "var(--radius-sm)",
                background: "var(--bg)",
                border: "1px solid var(--border)",
                color: "var(--text-muted)",
                fontSize: ".85rem",
                textAlign: "center",
              }}
            >
              Không có thiết bị hoạt động trong phòng này
            </div>
          ) : (
            <div className="device-grid">
              {devices.map((d) => (
                <button
                  key={d.id}
                  className={`device-option ${String(form.device_id) === String(d.id) ? "selected" : ""}`}
                  onClick={() => set("device_id", d.id)}
                >
                  💻 {d.name}
                  {d.device_type && (
                    <div className="device-option-type">{d.device_type}</div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bước 3: Mô tả lỗi */}
      {form.device_id && (
        <div className="form-group">
          <div className="step-label">
            <span className="step-badge">3</span> Mô tả lỗi của{" "}
            {selectedDevice?.name}
          </div>
          <textarea
            className="form-textarea"
            rows={4}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Mô tả chi tiết: không bật được, màn hình hỏng, bàn phím liệt..."
            autoFocus
          />
        </div>
      )}

      {form.device_id && (
        <button
          className="btn btn-primary"
          style={{ width: "100%" }}
          onClick={submit}
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="spinner spinner-sm" /> Đang gửi...
            </>
          ) : (
            "📨 Gửi báo lỗi"
          )}
        </button>
      )}

      {!form.room_id && (
        <div
          style={{
            marginTop: 8,
            padding: "12px",
            background: "var(--violet-light)",
            borderRadius: "var(--radius-sm)",
            fontSize: ".82rem",
            color: "var(--violet)",
            lineHeight: 1.6,
          }}
        >
          💡 Chọn phòng bạn đang ngồi để xem danh sách thiết bị
        </div>
      )}
    </div>
  );
}

function ReportTable({ reports, loading, isAdmin, onResolve }) {
  return (
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      <div
        style={{
          padding: "18px 22px 14px",
          borderBottom: "1px solid var(--border)",
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          color: "var(--text-h)",
        }}
      >
        📋 {isAdmin ? "Tất cả báo lỗi" : "Báo lỗi của tôi"}
      </div>
      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
          <div className="spinner" />
        </div>
      ) : reports.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: "3rem" }}>🔔</span>
          <p>Chưa có báo lỗi nào</p>
        </div>
      ) : (
        <table className="tbl">
          <thead>
            <tr>
              <th>Thiết bị</th>
              {isAdmin && <th>Người báo</th>}
              <th>Mô tả lỗi</th>
              <th>Ngày</th>
              <th>Trạng thái</th>
              {isAdmin && <th style={{ textAlign: "right" }}>Thao tác</th>}
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.id || r._id}>
                <td>
                  <span style={{ fontWeight: 600, color: "var(--text-h)" }}>
                    {r.device?.name || "—"}
                  </span>
                  {r.device?.room && (
                    <div
                      style={{
                        fontSize: ".78rem",
                        color: "var(--text-muted)",
                        marginTop: 2,
                      }}
                    >
                      📍 {r.device.room.name}
                    </div>
                  )}
                </td>
                {isAdmin && (
                  <td style={{ fontSize: ".85rem" }}>{r.user?.name || "—"}</td>
                )}
                <td
                  style={{
                    color: "var(--text-b)",
                    fontSize: ".85rem",
                    maxWidth: 220,
                  }}
                >
                  <div
                    style={{
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {r.description}
                  </div>
                </td>
                <td
                  style={{
                    color: "var(--text-muted)",
                    fontSize: ".83rem",
                    whiteSpace: "nowrap",
                  }}
                >
                  {r.created_at
                    ? new Date(r.created_at).toLocaleDateString("vi-VN")
                    : "—"}
                </td>
                <td>
                  <span
                    className={`badge ${STATUS_BADGE[r.status] || "badge-gray"}`}
                  >
                    {STATUS_LABEL[r.status] || r.status}
                  </span>
                </td>
                {isAdmin && (
                  <td>
                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        justifyContent: "flex-end",
                        flexWrap: "wrap",
                      }}
                    >
                      {r.status === "pending" && (
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{
                            color: "#3a7ab8",
                            background: "var(--blue-light)",
                          }}
                          onClick={() => onResolve(r.id, "processing")}
                        >
                          🔧 Xử lý
                        </button>
                      )}
                      {r.status !== "resolved" && (
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ color: "#1e8a50", background: "#edfaf2" }}
                          onClick={() => onResolve(r.id, "resolved")}
                        >
                          ✅ Đã sửa
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function ReportsPage() {
  const toast = useToast();
  const { isAdmin } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await API.get(isAdmin() ? "/reports/all" : "/reports");
      setReports(res.data?.reports || res.data || []);
    } catch {
      toast.error("Không thể tải danh sách báo lỗi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resolve = async (id, status) => {
    try {
      await API.put(`/reports/${id}`, { status });
      toast.success("Đã cập nhật trạng thái!");
      load();
    } catch {
      toast.error("Không thể cập nhật trạng thái");
    }
  };

  return (
    <>
      <style>{rpStyles}</style>
      <div className="page-header">
        <div className="page-title">
          <span>🔔</span> Báo lỗi thiết bị
        </div>
      </div>
      {isAdmin() ? (
        <ReportTable
          reports={reports}
          loading={loading}
          isAdmin={true}
          onResolve={resolve}
        />
      ) : (
        <div className="report-layout">
          <ReportForm onSuccess={load} />
          <ReportTable
            reports={reports}
            loading={loading}
            isAdmin={false}
            onResolve={resolve}
          />
        </div>
      )}
    </>
  );
}
