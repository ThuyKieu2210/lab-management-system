import { useState, useEffect } from "react";
import API from "../api/api";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";

const STATUS_BADGE = {
  pending: "badge-peach",
  approved: "badge-green",
  rejected: "badge-red",
  cancelled: "badge-gray",
};
const STATUS_LABEL = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  cancelled: "Đã hủy",
};

const bookStyles = `
  .booking-layout {
    display: grid;
    grid-template-columns: 340px 1fr;
    gap: 20px;
    align-items: start;
  }
  @media (max-width: 960px) { .booking-layout { grid-template-columns: 1fr; } }

  .book-form-card {
    background: white;
    border-radius: var(--radius-lg);
    border: 1px solid var(--border);
    padding: 24px;
    box-shadow: var(--shadow-sm);
    position: sticky;
    top: 20px;
  }
  .book-form-title {
    font-family: var(--font-display);
    font-size: 1rem; font-weight: 800;
    color: var(--text-h);
    margin-bottom: 18px;
    display: flex; align-items: center; gap: 8px;
  }
  .booking-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .field-error { font-size: .76rem; color: #c0203a; margin-top: 4px; font-weight: 600; }
  .notify-banner {
    background: #edfaf2; border: 1px solid #b0e8c8;
    border-radius: var(--radius-sm); padding: 10px 14px;
    font-size: .82rem; color: #1a7a45; font-weight: 600;
    margin-top: 12px; line-height: 1.5;
  }
  .approved-note {
    font-size: .75rem; color: var(--text-muted);
    font-style: italic; white-space: nowrap;
  }
`;

function BookingForm({ onSuccess }) {
  const toast = useToast();
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState({
    room_id: "",
    date: "",
    start_time: "",
    end_time: "",
    purpose: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    setErrors((p) => ({ ...p, [k]: "" }));
  };

  useEffect(() => {
    API.get("/rooms")
      .then((r) => setRooms(r.data?.rooms || r.data || []))
      .catch(() => {});
  }, []);

  const validate = () => {
    const errs = {};
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const nowTime = now.toTimeString().slice(0, 5);

    if (!form.room_id) errs.room_id = "Vui lòng chọn phòng";
    if (!form.date) errs.date = "Vui lòng chọn ngày";
    if (!form.start_time) errs.start_time = "Vui lòng chọn giờ bắt đầu";
    if (!form.end_time) errs.end_time = "Vui lòng chọn giờ kết thúc";

    if (form.date && form.date < today)
      errs.date = "Không thể đặt phòng trong quá khứ";

    if (form.date === today && form.start_time && form.start_time <= nowTime)
      errs.start_time = "Giờ bắt đầu phải sau thời điểm hiện tại";

    if (form.start_time && form.end_time && form.end_time <= form.start_time)
      errs.end_time = "Giờ kết thúc phải sau giờ bắt đầu";

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await API.post("/bookings", form);
      toast.success("Đặt phòng thành công! Vui lòng chờ Admin duyệt.");
      setForm({
        room_id: "",
        date: "",
        start_time: "",
        end_time: "",
        purpose: "",
      });
      setErrors({});
      onSuccess();
    } catch (e) {
      toast.error(e.response?.data?.message || "Đặt phòng thất bại");
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="book-form-card">
      <div className="book-form-title">📅 Đặt phòng mới</div>

      <div className="form-group">
        <label className="form-label">Phòng *</label>
        <select
          className="form-select"
          value={form.room_id}
          onChange={(e) => set("room_id", e.target.value)}
          style={errors.room_id ? { borderColor: "#c0203a" } : {}}
        >
          <option value="">-- Chọn phòng --</option>
          {rooms
            .filter((r) => r.status === "available")
            .map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} {r.capacity ? `(${r.capacity} chỗ)` : ""}
              </option>
            ))}
        </select>
        {errors.room_id && (
          <div className="field-error">⚠ {errors.room_id}</div>
        )}
      </div>

      <div className="form-group">
        <label className="form-label">Ngày *</label>
        <input
          className="form-input"
          type="date"
          min={today}
          value={form.date}
          onChange={(e) => set("date", e.target.value)}
          style={errors.date ? { borderColor: "#c0203a" } : {}}
        />
        {errors.date && <div className="field-error">⚠ {errors.date}</div>}
      </div>

      <div className="booking-row">
        <div className="form-group">
          <label className="form-label">Bắt đầu *</label>
          <input
            className="form-input"
            type="time"
            value={form.start_time}
            onChange={(e) => set("start_time", e.target.value)}
            style={errors.start_time ? { borderColor: "#c0203a" } : {}}
          />
          {errors.start_time && (
            <div className="field-error">⚠ {errors.start_time}</div>
          )}
        </div>
        <div className="form-group">
          <label className="form-label">Kết thúc *</label>
          <input
            className="form-input"
            type="time"
            value={form.end_time}
            onChange={(e) => set("end_time", e.target.value)}
            style={errors.end_time ? { borderColor: "#c0203a" } : {}}
          />
          {errors.end_time && (
            <div className="field-error">⚠ {errors.end_time}</div>
          )}
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Mục đích sử dụng</label>
        <textarea
          className="form-textarea"
          rows={3}
          value={form.purpose}
          onChange={(e) => set("purpose", e.target.value)}
          placeholder="Mô tả mục đích sử dụng phòng..."
        />
      </div>

      <button
        className="btn btn-primary"
        style={{ width: "100%" }}
        onClick={submit}
        disabled={loading}
      >
        {loading ? (
          <>
            <span className="spinner spinner-sm" /> Đang đặt...
          </>
        ) : (
          "✅ Xác nhận đặt phòng"
        )}
      </button>

      <div className="notify-banner">
        📬 Sau khi đặt, Admin sẽ xét duyệt. Vào lại trang này để kiểm tra trạng
        thái.
      </div>
    </div>
  );
}

function BookingTable({ bookings, loading, isAdmin, onApprove, onCancel }) {
  return (
    <div
      className="card"
      style={{ padding: 0, overflow: "hidden", minWidth: 0 }}
    >
      <div
        style={{
          padding: "18px 22px 14px",
          borderBottom: "1px solid var(--border)",
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          color: "var(--text-h)",
        }}
      >
        📋 {isAdmin ? "Tất cả lịch đặt" : "Lịch đặt của tôi"}
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
          <div className="spinner" />
        </div>
      ) : bookings.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: "3rem" }}>📅</span>
          <p>Chưa có lịch đặt nào</p>
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Phòng</th>
                <th>Ngày</th>
                <th>Giờ</th>
                {isAdmin && <th>Người đặt</th>}
                <th>Trạng thái</th>
                <th style={{ textAlign: "right" }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id || b._id}>
                  <td>
                    <div style={{ fontWeight: 600, color: "var(--text-h)" }}>
                      {b.room?.name || "—"}
                    </div>
                    {b.purpose && (
                      <div
                        style={{
                          fontSize: ".76rem",
                          color: "var(--text-muted)",
                          marginTop: 2,
                        }}
                      >
                        📝 {b.purpose}
                      </div>
                    )}
                  </td>
                  <td
                    style={{
                      color: "var(--text-muted)",
                      fontSize: ".85rem",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {b.date
                      ? new Date(b.date).toLocaleDateString("vi-VN")
                      : "—"}
                  </td>
                  <td style={{ fontSize: ".85rem", whiteSpace: "nowrap" }}>
                    {b.start_time} – {b.end_time}
                  </td>
                  {isAdmin && (
                    <td style={{ fontSize: ".85rem" }}>
                      {b.user?.name || "—"}
                    </td>
                  )}
                  <td>
                    <span
                      className={`badge ${STATUS_BADGE[b.status] || "badge-gray"}`}
                    >
                      {STATUS_LABEL[b.status] || b.status}
                    </span>
                  </td>
                  <td>
                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        justifyContent: "flex-end",
                        alignItems: "center",
                        flexWrap: "wrap",
                      }}
                    >
                      {/* Admin: duyệt / từ chối booking pending */}
                      {isAdmin && b.status === "pending" && (
                        <>
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ color: "#1e8a50", background: "#edfaf2" }}
                            onClick={() => onApprove(b.id, "approved")}
                          >
                            ✅ Duyệt
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => onApprove(b.id, "rejected")}
                          >
                            ❌ Từ chối
                          </button>
                        </>
                      )}
                      {/* Lecturer: chỉ hủy được booking pending */}
                      {!isAdmin && b.status === "pending" && (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => onCancel(b)}
                        >
                          🗑 Hủy
                        </button>
                      )}
                      {/* Booking đã duyệt → ghi chú liên hệ Admin */}
                      {!isAdmin && b.status === "approved" && (
                        <div className="approved-note">
                          Liên hệ Admin để hủy
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function BookingPage() {
  const toast = useToast();
  const { isAdmin } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const endpoint = isAdmin() ? "/bookings/all" : "/bookings";
      const res = await API.get(endpoint);
      setBookings(res.data?.bookings || res.data || []);
    } catch {
      toast.error("Không thể tải lịch đặt phòng");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const cancel = async (b) => {
    if (b.status === "approved") {
      toast.error("Lịch đã được duyệt — vui lòng liên hệ Admin để hủy");
      return;
    }
    if (!confirm("Hủy lịch đặt này?")) return;
    try {
      await API.delete(`/bookings/${b.id}`);
      toast.success("Đã hủy lịch đặt");
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || "Không thể hủy lịch đặt");
    }
  };

  const approve = async (id, status) => {
    try {
      await API.put(`/bookings/${id}`, { status });
      toast.success(status === "approved" ? "Đã duyệt!" : "Đã từ chối");
      load();
    } catch {
      toast.error("Không thể cập nhật trạng thái");
    }
  };

  return (
    <>
      <style>{bookStyles}</style>
      <div className="page-header">
        <div className="page-title">
          <span>📅</span> Đặt phòng thực hành
        </div>
      </div>

      {isAdmin() ? (
        /* Admin: bảng full width */
        <BookingTable
          bookings={bookings}
          loading={loading}
          isAdmin={true}
          onApprove={approve}
          onCancel={cancel}
        />
      ) : (
        /* Lecturer: form trái + bảng phải */
        <div className="booking-layout">
          <BookingForm onSuccess={load} />
          <BookingTable
            bookings={bookings}
            loading={loading}
            isAdmin={false}
            onApprove={approve}
            onCancel={cancel}
          />
        </div>
      )}
    </>
  );
}
