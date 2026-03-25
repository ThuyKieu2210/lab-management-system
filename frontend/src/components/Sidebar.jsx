import { useAuth } from "../context/AuthContext";
import { useLocation } from "react-router-dom";

const IC = {
  dashboard: (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
    </svg>
  ),
  users: (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  rooms: (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  devices: (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  ),
  booking: (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  report: (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  // ── MỚI: icon mạng ──
  network: (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="5" r="2" />
      <circle cx="5" cy="19" r="2" />
      <circle cx="19" cy="19" r="2" />
      <path d="M12 7v4M8.5 17.5l-2-2M15.5 17.5l2-2M10 11l-3 4.5M14 11l3 4.5" />
    </svg>
  ),
  logout: (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
};

const ROLE_LABEL = {
  admin: "Quản trị viên",
  lecturer: "Giảng viên",
  student: "Sinh viên",
};
const ROLE_COLOR = {
  admin: "#C688EB",
  lecturer: "#92B9E3",
  student: "#FBA2D0",
};

const sidebarStyles = `
  .sidebar {
    position: fixed; top: 0; left: 0;
    width: var(--sidebar-w); height: 100vh;
    background: var(--sidebar-bg);
    display: flex; flex-direction: column;
    z-index: 100;
    border-right: 1px solid rgba(255,255,255,.05);
    overflow-y: auto;
  }
  .sidebar-logo {
    padding: 28px 20px 20px;
    display: flex; align-items: center; gap: 10px;
    border-bottom: 1px solid rgba(255,255,255,.06);
    margin-bottom: 8px;
  }
  .sidebar-logo-icon {
    width: 38px; height: 38px; border-radius: 12px;
    background: linear-gradient(135deg, var(--violet), var(--lavender));
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
    box-shadow: 0 4px 16px rgba(108,126,225,.4);
  }
  .sidebar-logo-icon svg { fill: white; width: 18px; height: 18px; }
  .sidebar-logo-text { font-family: var(--font-display); font-weight: 900; font-size: 1rem; color: white; line-height: 1.1; }
  .sidebar-logo-text small { display: block; font-size: .68rem; font-weight: 500; color: rgba(255,255,255,.35); margin-top: 2px; }

  .sidebar-section { padding: 0 12px; margin-bottom: 4px; }
  .sidebar-section-label {
    font-size: .66rem; font-weight: 700; letter-spacing: 1px;
    color: rgba(255,255,255,.25); text-transform: uppercase;
    padding: 10px 10px 6px;
  }
  .nav-item {
    display: flex; align-items: center; gap: 10px;
    padding: 10px 12px;
    border-radius: 11px;
    cursor: pointer;
    color: var(--sidebar-text);
    font-family: var(--font-display);
    font-size: .88rem; font-weight: 600;
    transition: background .15s, color .15s;
    margin-bottom: 2px;
    user-select: none;
    border: none; background: none; width: 100%; text-align: left;
  }
  .nav-item svg { flex-shrink: 0; }
  .nav-item:hover { background: rgba(255,255,255,.06); color: rgba(255,255,255,.9); }
  .nav-item.active { background: var(--sidebar-act); color: white; }
  .nav-item.active svg { color: var(--violet); }

  .sidebar-user {
    margin-top: auto;
    padding: 14px 12px;
    border-top: 1px solid rgba(255,255,255,.06);
  }
  .user-card {
    display: flex; align-items: center; gap: 10px;
    padding: 10px 12px;
    border-radius: 13px;
    background: rgba(255,255,255,.04);
    margin-bottom: 8px;
  }
  .user-avatar {
    width: 34px; height: 34px; border-radius: 10px;
    display: flex; align-items: center; justify-content: center;
    font-family: var(--font-display); font-weight: 800; font-size: .85rem; color: white;
    flex-shrink: 0;
  }
  .user-info { overflow: hidden; }
  .user-name {
    font-family: var(--font-display); font-size: .85rem; font-weight: 700;
    color: rgba(255,255,255,.9); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .user-role { font-size: .72rem; font-weight: 500; }
`;

export default function Sidebar({ onNavigate }) {
  const location = useLocation();
  const current = location.pathname.replace("/", "");
  const { user, logout, isAdmin, hasRole } = useAuth();

  const nav = (page) => onNavigate(page);
  const item = (page, label, icon) => (
    <button
      className={`nav-item ${current === page ? "active" : ""}`}
      onClick={() => nav(page)}
    >
      {icon} {label}
    </button>
  );

  return (
    <>
      <style>{sidebarStyles}</style>
      <aside className="sidebar">
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </div>
          <div className="sidebar-logo-text">
            LabSystem
            <small>Quản lý phòng thực hành</small>
          </div>
        </div>

        {/* Tổng quan */}
        <div className="sidebar-section">
          <div className="sidebar-section-label">Tổng quan</div>
          {item("dashboard", "Dashboard", IC.dashboard)}
        </div>

        {/* Admin: Quản lý */}
        {isAdmin() && (
          <div className="sidebar-section">
            <div className="sidebar-section-label">Quản lý</div>
            {item("users", "Người dùng", IC.users)}
            {item("rooms", "Phòng thực hành", IC.rooms)}
            {item("devices", "Thiết bị", IC.devices)}
          </div>
        )}

        {/* Non-admin: Tiện ích */}
        {!isAdmin() && (
          <div className="sidebar-section">
            <div className="sidebar-section-label">Tiện ích</div>
            {item("rooms", "Phòng thực hành", IC.rooms)}
            {item("devices", "Thiết bị", IC.devices)}
          </div>
        )}

        {/* Hoạt động */}
        <div className="sidebar-section">
          <div className="sidebar-section-label">Hoạt động</div>
          {hasRole("admin", "lecturer") &&
            item("booking", "Đặt phòng", IC.booking)}
          {item("reports", "Báo lỗi thiết bị", IC.report)}
        </div>

        {/* Admin only: Mạng & Bảo mật */}
        {isAdmin() && (
          <div className="sidebar-section">
            <div className="sidebar-section-label">Mạng & Bảo mật</div>
            {item("network", "Quản lý mạng", IC.network)}
          </div>
        )}

        {/* User card */}
        <div className="sidebar-user">
          <div className="user-card">
            <div
              className="user-avatar"
              style={{
                background: `linear-gradient(135deg, ${ROLE_COLOR[user?.role] || "#6C7EE1"}, #6C7EE1)`,
              }}
            >
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="user-info">
              <div className="user-name">{user?.name || "User"}</div>
              <div
                className="user-role"
                style={{ color: ROLE_COLOR[user?.role] || "#9999b8" }}
              >
                {ROLE_LABEL[user?.role] || user?.role}
              </div>
            </div>
          </div>
          <button
            className="nav-item"
            onClick={logout}
            style={{ color: "#f87a8a" }}
          >
            {IC.logout} Đăng xuất
          </button>
        </div>
      </aside>
    </>
  );
}
