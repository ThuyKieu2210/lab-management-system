import { useState, useEffect } from "react";
import API from "../api/api";
import { useToast } from "../context/ToastContext";

const ROLE_LABEL = {
  admin: "Admin",
  lecturer: "Giảng viên",
  student: "Sinh viên",
};
const ROLE_BADGE = {
  admin: "badge-violet",
  lecturer: "badge-blue",
  student: "badge-pink",
};
const ROLE_COLOR = {
  admin: "#C688EB",
  lecturer: "#92B9E3",
  student: "#FBA2D0",
};

const modalStyles = `
  .user-modal-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; }
  .user-modal-grid .full { grid-column: 1 / -1; }
  .reset-pwd-box {
    background: var(--violet-light);
    border: 1.5px dashed rgba(108,126,225,.3);
    border-radius: var(--radius-sm);
    padding: 12px 14px;
    margin-bottom: 16px;
  }
  .reset-pwd-label {
    font-size: .78rem; font-weight: 700;
    color: var(--violet); margin-bottom: 8px;
    display: flex; align-items: center; gap: 6px;
  }
`;

function UserModal({ user, onClose, onSave }) {
  const toast = useToast();
  const isEdit = !!user?.id;
  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    password: "",
    role: user?.role || "student",
    phone: user?.phone || "",
  });
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    if (!form.name || !form.email) {
      toast.error("Vui lòng nhập đủ thông tin");
      return;
    }
    if (!isEdit && !form.password) {
      toast.error("Vui lòng nhập mật khẩu");
      return;
    }
    setLoading(true);
    try {
      if (isEdit) {
        await API.put(`/users/${user.id}`, {
          name: form.name,
          email: form.email,
          role: form.role,
          phone: form.phone,
          ...(form.password ? { password: form.password } : {}),
        });
      } else {
        await API.post("/users", form);
      }
      toast.success(
        isEdit ? "Cập nhật thành công!" : "Thêm người dùng thành công!",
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
      <style>{modalStyles}</style>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">
            {isEdit ? "✏️ Sửa thông tin người dùng" : "➕ Thêm người dùng mới"}
          </div>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="user-modal-grid">
          {/* Họ tên */}
          <div className="form-group full">
            <label className="form-label">Họ và tên *</label>
            <input
              className="form-input"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Nguyễn Văn A"
            />
          </div>

          {/* Email */}
          <div className="form-group full">
            <label className="form-label">Email *</label>
            <input
              className="form-input"
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="email@example.com"
            />
          </div>

          {/* Phone + Role cùng hàng */}
          <div className="form-group">
            <label className="form-label">Số điện thoại</label>
            <input
              className="form-input"
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="0901234567"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Vai trò *</label>
            <select
              className="form-select"
              value={form.role}
              onChange={(e) => set("role", e.target.value)}
            >
              <option value="student">Sinh viên</option>
              <option value="lecturer">Giảng viên</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        {/* Mật khẩu */}
        {isEdit ? (
          <div className="reset-pwd-box">
            <div className="reset-pwd-label">
              🔑 Đặt lại mật khẩu (tuỳ chọn)
            </div>
            <input
              className="form-input"
              type="password"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              placeholder="Để trống nếu không muốn thay đổi"
              style={{ background: "white" }}
            />
            <div
              style={{
                fontSize: ".75rem",
                color: "var(--text-muted)",
                marginTop: 6,
              }}
            >
              ℹ️ Chỉ nhập khi muốn đặt lại mật khẩu cho người dùng này
            </div>
          </div>
        ) : (
          <div className="form-group">
            <label className="form-label">Mật khẩu *</label>
            <input
              className="form-input"
              type="password"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
            />
          </div>
        )}

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button className="btn btn-primary" onClick={save} disabled={loading}>
            {loading ? (
              <span className="spinner spinner-sm" />
            ) : isEdit ? (
              "💾 Lưu thay đổi"
            ) : (
              "➕ Thêm người dùng"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("");
  const [modal, setModal] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await API.get("/users");
      setUsers(res.data?.users || res.data || []);
    } catch {
      toast.error("Không thể tải danh sách người dùng");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const del = async (u) => {
    if (
      !confirm(`Xóa người dùng "${u.name}"?\nHành động này không thể hoàn tác.`)
    )
      return;
    try {
      await API.delete(`/users/${u.id}`);
      toast.success("Đã xóa người dùng");
      load();
    } catch {
      toast.error("Không thể xóa người dùng");
    }
  };

  const filtered = users.filter(
    (u) =>
      (u.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase())) &&
      (!filterRole || u.role === filterRole),
  );

  // Đếm theo role
  const counts = users.reduce((acc, u) => {
    acc[u.role] = (acc[u.role] || 0) + 1;
    return acc;
  }, {});

  return (
    <>
      {/* Stats nhỏ */}
      <div className="page-header">
        <div className="page-title">
          <span>👥</span> Quản lý người dùng
        </div>
        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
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
              placeholder="Tìm tên, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select"
            style={{ width: "auto", padding: "9px 36px 9px 12px" }}
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
          >
            <option value="">Tất cả vai trò</option>
            <option value="admin">Admin</option>
            <option value="lecturer">Giảng viên</option>
            <option value="student">Sinh viên</option>
          </select>
          <button className="btn btn-primary" onClick={() => setModal("add")}>
            + Thêm người dùng
          </button>
        </div>
      </div>

      {/* Summary badges */}
      <div
        style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}
      >
        {[
          { role: "admin", label: "Admin", color: "var(--lavender)" },
          { role: "lecturer", label: "Giảng viên", color: "var(--blue)" },
          { role: "student", label: "Sinh viên", color: "var(--pink)" },
        ].map(({ role, label, color }) => (
          <div
            key={role}
            style={{
              background: "white",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
              padding: "10px 18px",
              display: "flex",
              alignItems: "center",
              gap: 10,
              boxShadow: "var(--shadow-sm)",
            }}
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
              {counts[role] || 0}
            </span>
            <span style={{ fontSize: ".83rem", color: "var(--text-muted)" }}>
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div
            style={{ display: "flex", justifyContent: "center", padding: 60 }}
          >
            <div className="spinner" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <svg
              width="44"
              height="44"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
            </svg>
            <p>Không có người dùng nào</p>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Người dùng</th>
                <th>Email</th>
                <th>Vai trò</th>
                <th>Ngày tạo</th>
                <th style={{ textAlign: "right" }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id || u._id}>
                  <td>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 12 }}
                    >
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 11,
                          flexShrink: 0,
                          background: `linear-gradient(135deg, ${ROLE_COLOR[u.role] || "#9999b8"}, #6C7EE1)`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "white",
                          fontFamily: "var(--font-display)",
                          fontWeight: 800,
                          fontSize: ".9rem",
                        }}
                      >
                        {u.name?.[0]?.toUpperCase()}
                      </div>
                      <div>
                        <div
                          style={{
                            fontWeight: 600,
                            color: "var(--text-h)",
                            fontSize: ".92rem",
                          }}
                        >
                          {u.name}
                        </div>
                        {u.phone && (
                          <div
                            style={{
                              fontSize: ".76rem",
                              color: "var(--text-muted)",
                              marginTop: 2,
                            }}
                          >
                            📞 {u.phone}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td
                    style={{ color: "var(--text-muted)", fontSize: ".88rem" }}
                  >
                    {u.email}
                  </td>
                  <td>
                    <span
                      className={`badge ${ROLE_BADGE[u.role] || "badge-gray"}`}
                    >
                      {ROLE_LABEL[u.role] || u.role}
                    </span>
                  </td>
                  <td
                    style={{ color: "var(--text-muted)", fontSize: ".84rem" }}
                  >
                    {u.created_at
                      ? new Date(u.created_at).toLocaleDateString("vi-VN")
                      : u.createdAt
                        ? new Date(u.createdAt).toLocaleDateString("vi-VN")
                        : "—"}
                  </td>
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
                        onClick={() => setModal(u)}
                      >
                        ✏️ Sửa
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => del(u)}
                      >
                        🗑 Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <UserModal
          user={modal === "add" ? null : modal}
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
