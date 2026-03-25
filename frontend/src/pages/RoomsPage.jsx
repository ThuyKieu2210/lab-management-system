import { useState, useEffect } from "react";
import API from "../api/api";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";

// Thêm "closed" vào đây
const STATUS_BADGE = {
  available: "badge-green",
  maintenance: "badge-peach",
  closed: "badge-red",
};
const STATUS_LABEL = {
  available: "Sẵn sàng",
  maintenance: "Bảo trì",
  closed: "Đóng cửa",
};

function RoomModal({ room, onClose, onSave }) {
  const toast = useToast();
  const isEdit = !!room?.id;
  const [form, setForm] = useState({
    name: room?.name || "",
    capacity: room?.capacity || "",
    location: room?.location || "",
    description: room?.description || "",
    status: room?.status || "available",
  });
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    if (!form.name) {
      toast.error("Vui lòng nhập tên phòng");
      return;
    }
    setLoading(true);
    try {
      if (isEdit) await API.put(`/rooms/${room.id}`, form);
      else await API.post("/rooms", form);
      toast.success(
        isEdit ? "Cập nhật phòng thành công!" : "Thêm phòng thành công!",
      );
      onSave();
    } catch (e) {
      toast.error(e.response?.data?.message || "Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">
            {isEdit ? "✏️ Sửa phòng" : "🏫 Thêm phòng mới"}
          </div>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="form-group">
          <label className="form-label">Tên phòng *</label>
          <input
            className="form-input"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="VD: Lab A101"
          />
        </div>
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
        >
          <div className="form-group">
            <label className="form-label">Sức chứa (người)</label>
            <input
              className="form-input"
              type="number"
              value={form.capacity}
              onChange={(e) => set("capacity", e.target.value)}
              placeholder="30"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Trạng thái</label>
            <select
              className="form-select"
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
            >
              <option value="available">Sẵn sàng</option>
              <option value="maintenance">Bảo trì</option>
              <option value="closed">Đóng cửa</option>
            </select>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Vị trí</label>
          <input
            className="form-input"
            value={form.location}
            onChange={(e) => set("location", e.target.value)}
            placeholder="VD: Tòa A, Tầng 2"
          />
        </div>
        <div className="form-group">
          <label className="form-label">Mô tả</label>
          <textarea
            className="form-textarea"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Mô tả về phòng..."
          />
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
              "➕ Thêm phòng"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

const roomStyles = `
  .room-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
  .room-card {
    background: white; border-radius: var(--radius-lg);
    border: 1px solid var(--border); padding: 22px;
    box-shadow: var(--shadow-sm);
    transition: transform .2s, box-shadow .2s;
    animation: slideUp .3s ease both;
  }
  .room-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
  .room-card-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 10px; }
  .room-name { font-family: var(--font-display); font-size: 1rem; font-weight: 800; color: var(--text-h); }
  .room-meta { font-size: .8rem; color: var(--text-muted); margin-top: 3px; display:flex; gap:10px; flex-wrap:wrap; }
  .room-desc { font-size: .86rem; color: var(--text-b); line-height: 1.5; margin: 10px 0; min-height: 36px; }
  .room-footer { display: flex; gap: 8px; align-items: center; }
`;

export default function RoomsPage() {
  const toast = useToast();
  const { isAdmin } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [modal, setModal] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await API.get("/rooms");
      setRooms(res.data?.rooms || res.data || []);
    } catch {
      toast.error("Không thể tải danh sách phòng");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const del = async (r) => {
    if (!confirm(`Xóa phòng "${r.name}"?`)) return;
    try {
      await API.delete(`/rooms/${r.id}`);
      toast.success("Đã xóa phòng");
      load();
    } catch {
      toast.error("Không thể xóa phòng");
    }
  };

  const filtered = rooms.filter(
    (r) =>
      r.name?.toLowerCase().includes(search.toLowerCase()) &&
      (!filterStatus || r.status === filterStatus),
  );

  return (
    <>
      <style>{roomStyles}</style>
      <div className="page-header">
        <div className="page-title">
          <span>🏫</span> Phòng thực hành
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
              placeholder="Tìm phòng..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select"
            style={{ width: "auto", padding: "9px 36px 9px 12px" }}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="available">Sẵn sàng</option>
            <option value="maintenance">Bảo trì</option>
            <option value="closed">Đóng cửa</option>
          </select>
          {isAdmin() && (
            <button className="btn btn-primary" onClick={() => setModal("add")}>
              + Thêm phòng
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 60 }}>
          <div className="spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: "3rem" }}>🏫</span>
          <p>Chưa có phòng nào</p>
        </div>
      ) : (
        <div className="room-grid">
          {filtered.map((r, i) => (
            <div
              key={r.id || r._id}
              className="room-card"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="room-card-header">
                <div>
                  <div className="room-name">{r.name}</div>
                  <div className="room-meta">
                    {r.capacity && <span>👥 {r.capacity} chỗ</span>}
                    {r.location && <span>📍 {r.location}</span>}
                  </div>
                </div>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    background: "var(--violet-light)",
                    color: "var(--violet)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.2rem",
                  }}
                >
                  🏫
                </div>
              </div>
              <div className="room-desc">
                {r.description || "Không có mô tả"}
              </div>
              <div className="room-footer">
                <span
                  className={`badge ${STATUS_BADGE[r.status] || "badge-gray"}`}
                >
                  {STATUS_LABEL[r.status] || r.status || "Không rõ"}
                </span>
                {isAdmin() && (
                  <div style={{ display: "flex", gap: 6, marginLeft: "auto" }}>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setModal(r)}
                    >
                      ✏️
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => del(r)}
                    >
                      🗑
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <RoomModal
          room={modal === "add" ? null : modal}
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
