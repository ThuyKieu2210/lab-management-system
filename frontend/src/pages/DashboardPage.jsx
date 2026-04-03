import { useState, useEffect } from "react";
import API from "../api/api";
import { useAuth } from "../context/AuthContext";

const STAT_STYLES = `
  .dash-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 16px;
    margin-bottom: 28px;
  }
  .stat-card {
    background: white;
    border-radius: var(--radius-lg);
    border: 1px solid var(--border);
    padding: 22px 24px;
    display: flex; align-items: center; gap: 16px;
    box-shadow: var(--shadow-sm);
    transition: transform .2s, box-shadow .2s;
    animation: fadeSlide .4s ease both;
    cursor: default;
  }
  .stat-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
  .stat-icon {
    width: 50px; height: 50px; border-radius: 14px;
    display: flex; align-items: center; justify-content: center;
    font-size: 1.4rem; flex-shrink: 0;
  }
  .stat-val {
    font-family: var(--font-display);
    font-size: 2rem; font-weight: 900;
    color: var(--text-h); line-height: 1;
  }
  .stat-label { font-size: .82rem; color: var(--text-muted); font-weight: 500; margin-top: 4px; }
  .stat-sub {
    font-size: .74rem; font-weight: 700;
    margin-top: 5px; display: inline-flex;
    align-items: center; gap: 4px;
    padding: 2px 8px; border-radius: 99px;
  }
  .section-title {
    font-family: var(--font-display);
    font-size: 1.05rem; font-weight: 800;
    color: var(--text-h); margin-bottom: 14px;
  }
  .dash-bottom { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; }
  @media (max-width: 900px) { .dash-bottom { grid-template-columns: 1fr; } }
  .quick-action {
    display: flex; align-items: center; gap: 12px;
    padding: 13px 16px; border-radius: var(--radius-md);
    background: var(--bg); border: 1px solid var(--border);
    cursor: pointer; transition: all .18s;
    font-family: var(--font-display); font-size: .88rem; font-weight: 600;
    color: var(--text-h); text-align: left; width: 100%;
    margin-bottom: 8px;
  }
  .quick-action:hover { background: var(--violet-light); border-color: rgba(108,126,225,.25); color: var(--violet); }
  .activity-item {
    display: flex; align-items: flex-start; gap: 12px;
    padding: 11px 0; border-bottom: 1px solid var(--border);
  }
  .activity-item:last-child { border-bottom: none; }
  .activity-dot { width: 8px; height: 8px; border-radius: 50%; margin-top: 6px; flex-shrink: 0; }
  .activity-text { font-size: .87rem; color: var(--text-b); line-height: 1.5; }
  .activity-time { font-size: .76rem; color: var(--text-muted); margin-top: 2px; }
  .role-banner {
    background: linear-gradient(135deg, var(--violet-light), var(--lavender-light));
    border: 1px solid rgba(108,126,225,.2);
    border-radius: var(--radius-lg);
    padding: 16px 20px;
    margin-bottom: 20px;
    display: flex; align-items: center; gap: 12px;
    font-size: .88rem; color: var(--violet-dark); font-weight: 600;
  }
`;

function StatCard({ cfg, value, sub, delay }) {
  return (
    <div className="stat-card" style={{ animationDelay: `${delay}ms` }}>
      <div
        className="stat-icon"
        style={{ background: cfg.bg, color: cfg.color }}
      >
        {cfg.icon}
      </div>
      <div>
        <div className="stat-val">{value ?? 0}</div>
        <div className="stat-label">{cfg.label}</div>
        {sub > 0 && (
          <div
            className="stat-sub"
            style={{ background: cfg.bg, color: cfg.color }}
          >
            ⚠️ {sub} {cfg.subLabel}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage({ onNavigate }) {
  const { user, isAdmin, isGiangVien, isSinhVien } = useAuth();
  const [globalStats, setGlobalStats] = useState({});
  const [myBookings, setMyBookings] = useState([]);
  const [myReports, setMyReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const calls = [
      API.get("/dashboard/stats").catch(() => ({ data: {} })),
      // Booking: admin & gv lấy của mình, sinh viên không cần
      !isSinhVien()
        ? API.get("/bookings").catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] }),
      // Reports: tất cả lấy của mình
      API.get("/reports").catch(() => ({ data: [] })),
    ];

    Promise.all(calls)
      .then(([s, b, r]) => {
        setGlobalStats(s.data);
        setMyBookings((b.data?.bookings || b.data || []).slice(0, 4));
        setMyReports((r.data?.reports || r.data || []).slice(0, 4));
      })
      .finally(() => setLoading(false));
  }, []);

  // ── Xây dựng stat cards theo role ──
  const buildStats = () => {
    if (isAdmin()) {
      // Admin: số liệu toàn hệ thống + cảnh báo pending
      return [
        {
          key: "rooms",
          label: "Phòng thực hành",
          icon: "🏫",
          bg: "var(--violet-light)",
          color: "var(--violet)",
          value: globalStats.rooms,
          sub: null,
        },
        {
          key: "devices",
          label: "Thiết bị",
          icon: "💻",
          bg: "var(--blue-light)",
          color: "#3a7ab8",
          value: globalStats.devices,
          sub: null,
        },
        {
          key: "bookings",
          label: "Lịch đặt phòng",
          icon: "📅",
          bg: "var(--pink-light)",
          color: "#b03070",
          value: globalStats.bookings,
          sub: globalStats.pendingBookings,
          subLabel: "chờ duyệt",
        },
        {
          key: "reports",
          label: "Báo lỗi thiết bị",
          icon: "🔔",
          bg: "var(--peach-light)",
          color: "#c06030",
          value: globalStats.reports,
          sub: globalStats.pendingReports,
          subLabel: "chưa xử lý",
        },
        {
          key: "users",
          label: "Người dùng",
          icon: "👥",
          bg: "var(--lavender-light)",
          color: "#8040b0",
          value: globalStats.users,
          sub: null,
        },
      ];
    }

    if (isGiangVien()) {
      // Giảng viên: số phòng available, thiết bị, booking của mình, báo lỗi của mình
      const myPendingBookings = myBookings.filter(
        (b) => b.status === "pending",
      ).length;
      const myPendingReports = myReports.filter(
        (r) => r.status === "pending",
      ).length;
      return [
        {
          key: "rooms",
          label: "Phòng sẵn sàng",
          icon: "🏫",
          bg: "var(--violet-light)",
          color: "var(--violet)",
          value: globalStats.rooms,
          sub: null,
        },
        {
          key: "devices",
          label: "Thiết bị",
          icon: "💻",
          bg: "var(--blue-light)",
          color: "#3a7ab8",
          value: globalStats.devices,
          sub: null,
        },
        {
          key: "bookings",
          label: "Lịch đặt của tôi",
          icon: "📅",
          bg: "var(--pink-light)",
          color: "#b03070",
          value: myBookings.length,
          sub: myPendingBookings,
          subLabel: "chờ duyệt",
        },
        {
          key: "reports",
          label: "Báo lỗi của tôi",
          icon: "🔔",
          bg: "var(--peach-light)",
          color: "#c06030",
          value: myReports.length,
          sub: myPendingReports,
          subLabel: "chưa xử lý",
        },
      ];
    }

    // Sinh viên: số phòng, thiết bị, báo lỗi của mình
    const myPendingReports = myReports.filter(
      (r) => r.status === "pending",
    ).length;
    return [
      {
        key: "rooms",
        label: "Phòng thực hành",
        icon: "🏫",
        bg: "var(--violet-light)",
        color: "var(--violet)",
        value: globalStats.rooms,
        sub: null,
      },
      {
        key: "devices",
        label: "Thiết bị",
        icon: "💻",
        bg: "var(--blue-light)",
        color: "#3a7ab8",
        value: globalStats.devices,
        sub: null,
      },
      {
        key: "reports",
        label: "Báo lỗi của tôi",
        icon: "🔔",
        bg: "var(--peach-light)",
        color: "#c06030",
        value: myReports.length,
        sub: myPendingReports,
        subLabel: "chờ xử lý",
      },
    ];
  };

  const statCards = buildStats();

  // ── Activity: chỉ hiện activity của chính mình (trừ admin hiện tên người) ──
  const activityItems = [
    ...myBookings.map((b) => ({
      dot: "var(--violet)",
      text: isAdmin()
        ? `Đặt phòng: ${b.room?.name || "Phòng"} — ${b.user?.name || ""}`
        : `Đặt phòng: ${b.room?.name || "Phòng"}`,
      time: b.date || b.created_at,
    })),
    ...myReports.map((r) => ({
      dot: "var(--peach)",
      text: isAdmin()
        ? `Báo lỗi: ${r.device?.name || "Thiết bị"} — ${r.user?.name || ""}`
        : `Báo lỗi: ${r.device?.name || "Thiết bị"}`,
      time: r.created_at,
    })),
  ].slice(0, 6);

  // ── Quick actions theo role ──
  const quickActions = [
    !isSinhVien() && { icon: "📅", label: "Đặt phòng mới", page: "booking" },
    { icon: "🔔", label: "Báo lỗi thiết bị", page: "reports" },
    isAdmin() && { icon: "🏫", label: "Quản lý phòng", page: "rooms" },
    isAdmin() && { icon: "💻", label: "Quản lý thiết bị", page: "devices" },
    isAdmin() && { icon: "👥", label: "Quản lý người dùng", page: "users" },
  ].filter(Boolean);

  const ROLE_BANNER = {
    admin: {
      text: "Bạn đang đăng nhập với quyền Quản trị viên — có toàn quyền hệ thống",
      icon: "🛡️",
    },
    lecturer: { text: "Bạn có thể đặt phòng và báo lỗi thiết bị", icon: "🎓" },
    student: {
      text: "Bạn có thể xem phòng, thiết bị và báo lỗi thiết bị",
      icon: "📚",
    },
  };
  const banner = ROLE_BANNER[user?.role];

  return (
    <>
      <style>{STAT_STYLES}</style>

      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-title">
            <span>👋</span> Xin chào, {user?.name?.split(" ").pop()}!
          </div>
          <div
            style={{
              color: "var(--text-muted)",
              fontSize: ".88rem",
              marginTop: 4,
            }}
          >
            {new Date().toLocaleDateString("vi-VN", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </div>
        </div>
      </div>

      {/* Role banner */}
      {banner && (
        <div className="role-banner">
          <span style={{ fontSize: "1.2rem" }}>{banner.icon}</span>
          {banner.text}
        </div>
      )}

      {/* Stat cards */}
      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 60 }}>
          <div className="spinner" />
        </div>
      ) : (
        <div className="dash-grid">
          {statCards.map((cfg, i) => (
            <StatCard
              key={cfg.key}
              cfg={cfg}
              value={cfg.value}
              sub={cfg.sub}
              delay={i * 80}
            />
          ))}
        </div>
      )}

      {/* Bottom */}
      <div className="dash-bottom">
        {/* Quick actions */}
        <div className="card">
          <div className="section-title">⚡ Thao tác nhanh</div>
          {quickActions.map((q) => (
            <button
              key={q.page}
              className="quick-action"
              onClick={() => onNavigate(q.page)}
            >
              <span style={{ fontSize: "1.1rem" }}>{q.icon}</span>
              {q.label}
              <span style={{ marginLeft: "auto", color: "var(--text-muted)" }}>
                ›
              </span>
            </button>
          ))}
        </div>

        {/* Recent activity — chỉ của chính mình */}
        <div className="card">
          <div className="section-title">
            📋 {isAdmin() ? "Hoạt động gần đây" : "Hoạt động của tôi"}
          </div>
          {activityItems.length === 0 ? (
            <div className="empty-state" style={{ padding: "30px 0" }}>
              <p>Chưa có hoạt động nào</p>
            </div>
          ) : (
            activityItems.map((a, i) => (
              <div key={i} className="activity-item">
                <div className="activity-dot" style={{ background: a.dot }} />
                <div>
                  <div className="activity-text">{a.text}</div>
                  {a.time && (
                    <div className="activity-time">
                      {new Date(a.time).toLocaleDateString("vi-VN")}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Network IP Status - For Admins Only */}
        {isAdmin() && (
        <div className="card">
          <div className="section-title">
            🌐 IP Thiết bị Online
          </div>
          {globalStats.activeIPs?.length === 0 ? (
             <div className="empty-state" style={{ padding: "30px 0" }}>
               <p>Chưa có IP tĩnh nào được cấp</p>
             </div>
          ) : (
             globalStats.activeIPs?.map((d, i) => (
                <div key={i} className="activity-item">
                  <div className="activity-dot" style={{ background: "var(--teal)" }} />
                  <div>
                    <div className="activity-text">{d.name}</div>
                    <div className="activity-time" style={{ fontFamily: "monospace", fontSize: "0.85rem", color: "var(--violet)" }}>{d.ip_address}</div>
                  </div>
                </div>
             ))
          )}
        </div>
        )}
      </div>
    </>
  );
}
