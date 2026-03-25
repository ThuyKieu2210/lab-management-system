import { useState, useEffect, useRef } from "react";
import API from "../api/api";
import { useToast } from "../context/ToastContext";

const NET_STATUS_BADGE = {
  online: "badge-green",
  offline: "badge-red",
  network_error: "badge-peach",
};
const NET_STATUS_LABEL = {
  online: "Online",
  offline: "Offline",
  network_error: "Lỗi mạng",
};
const LOG_BADGE = {
  login_success: "badge-green",
  login_failed: "badge-red",
  logout: "badge-gray",
};
const LOG_LABEL = {
  login_success: "Đăng nhập",
  login_failed: "Thất bại",
  logout: "Đăng xuất",
};

const styles = `
  .net-tabs { display:flex; gap:4px; background:var(--bg); border-radius:14px; padding:4px; margin-bottom:24px; }
  .net-tab {
    flex:1; padding:10px; text-align:center; border:none; background:transparent;
    border-radius:10px; cursor:pointer;
    font-family:var(--font-display); font-size:.85rem; font-weight:700;
    color:var(--text-muted); transition:all .2s;
  }
  .net-tab.active { background:white; color:var(--violet); box-shadow:0 2px 8px rgba(108,126,225,.15); }

  .net-stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px; margin-bottom:24px; }
  .net-stat-card {
    background:white; border-radius:var(--radius-lg); border:1px solid var(--border);
    padding:18px 20px; display:flex; align-items:center; gap:14px;
    box-shadow:var(--shadow-sm); cursor:pointer; transition:transform .15s;
  }
  .net-stat-card:hover { transform:translateY(-1px); }
  .net-stat-dot { width:12px; height:12px; border-radius:50%; flex-shrink:0; }
  .net-stat-val { font-family:var(--font-display); font-size:1.6rem; font-weight:900; color:var(--text-h); }
  .net-stat-lbl { font-size:.78rem; color:var(--text-muted); margin-top:2px; }

  .ping-btn {
    display:inline-flex; align-items:center; gap:6px;
    padding:5px 12px; border-radius:8px; border:none; cursor:pointer;
    font-family:var(--font-display); font-size:.78rem; font-weight:700;
    background:var(--blue-light); color:#3a7ab8; transition:all .2s;
  }
  .ping-btn:hover { background:#d0e8f8; }
  .ping-btn:disabled { opacity:.5; cursor:not-allowed; }
  .ping-pulse { display:inline-block; width:8px; height:8px; border-radius:50%; background:#1e8a50; animation:pulse 1s infinite; }
  @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.3)} }

  .topology-canvas { background:white; border-radius:var(--radius-lg); border:1px solid var(--border); box-shadow:var(--shadow-sm); overflow:hidden; }
  .topo-header { padding:16px 20px; border-bottom:1px solid var(--border); font-family:var(--font-display); font-weight:800; color:var(--text-h); display:flex; align-items:center; justify-content:space-between; }
  .topo-legend { display:flex; gap:16px; }
  .topo-legend-item { display:flex; align-items:center; gap:6px; font-size:.78rem; color:var(--text-muted); font-weight:600; }
  .topo-legend-dot { width:10px; height:10px; border-radius:50%; }

  .ip-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(130px,1fr)); gap:8px; }
  .ip-cell { padding:10px 12px; border-radius:var(--radius-sm); border:1.5px solid var(--border); font-family:var(--font-display); font-size:.78rem; font-weight:600; text-align:center; transition:all .15s; }
  .ip-cell.free { background:var(--bg); color:var(--text-muted); }
  .ip-cell.assigned { background:var(--violet-light); border-color:rgba(108,126,225,.3); color:var(--violet); }
  .ip-cell-device { font-size:.68rem; font-weight:500; margin-top:3px; color:var(--text-muted); }

  /* Summary badges giống DevicesPage */
  .net-summary { display:flex; gap:10px; margin-bottom:20px; flex-wrap:wrap; }
  .net-summary-badge {
    background:white; border:1px solid var(--border);
    border-radius:var(--radius-md); padding:10px 18px;
    display:flex; align-items:center; gap:10px;
    box-shadow:var(--shadow-sm); cursor:pointer; transition:all .15s;
  }
  .net-summary-badge:hover { border-color:var(--violet); background:var(--violet-light); }
  .net-summary-badge.active-filter { border-color:var(--violet); background:var(--violet-light); }
  .net-summary-badge-dot { width:10px; height:10px; border-radius:50%; }
  .net-summary-badge-val { font-family:var(--font-display); font-weight:700; font-size:.88rem; color:var(--text-h); }
  .net-summary-badge-lbl { font-size:.83rem; color:var(--text-muted); }
`;

function NetworkTopology({ devices, rooms }) {
  const getNetColor = (status) => {
    if (status === "online") return "#1e8a50";
    if (status === "network_error") return "#c06030";
    return "#9999b8";
  };
  const roomGroups = rooms.map((room, ri) => ({
    ...room,
    devices: devices.filter(
      (d) =>
        String(d.room_id) === String(room.id) ||
        String(d.room?.id) === String(room.id),
    ),
    x: 120 + (ri % 2) * 460,
    y: 200 + Math.floor(ri / 2) * 260,
  }));
  const svgH = 180 + Math.ceil(rooms.length / 2) * 260;

  return (
    <svg
      viewBox={`0 0 900 ${svgH}`}
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: "100%", height: "auto", display: "block" }}
    >
      <defs>
        <filter id="shadow">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.1" />
        </filter>
      </defs>
      <ellipse
        cx="450"
        cy="45"
        rx="80"
        ry="28"
        fill="#e8f2fc"
        stroke="#92B9E3"
        strokeWidth="1.5"
      />
      <text
        x="450"
        y="40"
        textAnchor="middle"
        fontSize="11"
        fontFamily="sans-serif"
        fill="#3a7ab8"
        fontWeight="700"
      >
        🌐 Internet
      </text>
      <text x="450" y="56" textAnchor="middle" fontSize="9" fill="#92B9E3">
        WAN
      </text>
      <rect
        x="400"
        y="90"
        width="100"
        height="46"
        rx="10"
        fill="#6C7EE1"
        opacity="0.15"
      />
      <rect
        x="400"
        y="90"
        width="100"
        height="46"
        rx="10"
        fill="none"
        stroke="#6C7EE1"
        strokeWidth="1.5"
      />
      <text
        x="450"
        y="110"
        textAnchor="middle"
        fontSize="11"
        fontFamily="sans-serif"
        fill="#6C7EE1"
        fontWeight="800"
      >
        🔀 Router
      </text>
      <text x="450" y="126" textAnchor="middle" fontSize="9" fill="#9999b8">
        Gateway chính
      </text>
      <line
        x1="450"
        y1="73"
        x2="450"
        y2="90"
        stroke="#92B9E3"
        strokeWidth="1.5"
        strokeDasharray="4,3"
      />
      {roomGroups.map((room) => {
        const swX = room.x,
          swY = room.y;
        const onlineCount = room.devices.filter(
          (d) => d.net_status === "online",
        ).length;
        return (
          <g key={room.id}>
            <line
              x1="450"
              y1="136"
              x2={swX}
              y2={swY - 4}
              stroke={onlineCount > 0 ? "#6C7EE1" : "#ddd"}
              strokeWidth="1.5"
              strokeDasharray={onlineCount > 0 ? "none" : "5,4"}
            />
            <rect
              x={swX - 60}
              y={swY - 28}
              width="120"
              height="50"
              rx="9"
              fill="white"
              stroke="#92B9E3"
              strokeWidth="1.5"
              filter="url(#shadow)"
            />
            <text
              x={swX}
              y={swY - 10}
              textAnchor="middle"
              fontSize="10"
              fontFamily="sans-serif"
              fill="#3a7ab8"
              fontWeight="800"
            >
              🔁 Switch
            </text>
            <text
              x={swX}
              y={swY + 6}
              textAnchor="middle"
              fontSize="9"
              fill="#9999b8"
            >
              {room.name} — {room.subnet || "N/A"}
            </text>
            {room.vlan_id && (
              <text
                x={swX}
                y={swY + 18}
                textAnchor="middle"
                fontSize="8"
                fill="#C688EB"
                fontWeight="700"
              >
                VLAN {room.vlan_id}
              </text>
            )}
            {room.devices.slice(0, 6).map((dev, di) => {
              const cols = 3,
                dX = swX - 80 + (di % cols) * 82,
                dY = swY + 46 + Math.floor(di / cols) * 74,
                col = getNetColor(dev.net_status);
              return (
                <g key={dev.id}>
                  <line
                    x1={swX}
                    y1={swY + 22}
                    x2={dX + 28}
                    y2={dY}
                    stroke={col}
                    strokeWidth="1"
                    opacity="0.5"
                  />
                  <rect
                    x={dX}
                    y={dY}
                    width="56"
                    height="46"
                    rx="8"
                    fill="white"
                    stroke={col}
                    strokeWidth="1.5"
                    filter="url(#shadow)"
                  />
                  <circle cx={dX + 46} cy={dY + 8} r="5" fill={col} />
                  {dev.net_status === "online" && (
                    <circle
                      cx={dX + 46}
                      cy={dY + 8}
                      r="5"
                      fill={col}
                      opacity="0.3"
                    >
                      <animate
                        attributeName="r"
                        values="5;8;5"
                        dur="2s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        values="0.3;0;0.3"
                        dur="2s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}
                  <text
                    x={dX + 28}
                    y={dY + 24}
                    textAnchor="middle"
                    fontSize="9"
                    fontFamily="sans-serif"
                    fill="#4a4a6a"
                    fontWeight="700"
                  >
                    💻
                  </text>
                  <text
                    x={dX + 28}
                    y={dY + 36}
                    textAnchor="middle"
                    fontSize="7.5"
                    fontFamily="sans-serif"
                    fill="#6a6a82"
                  >
                    {dev.name?.length > 7
                      ? dev.name.slice(0, 7) + "…"
                      : dev.name}
                  </text>
                  {dev.ip_address && (
                    <text
                      x={dX + 28}
                      y={dY + 46}
                      textAnchor="middle"
                      fontSize="6.5"
                      fontFamily="monospace"
                      fill="#9999b8"
                    >
                      {dev.ip_address}
                    </text>
                  )}
                </g>
              );
            })}
            {room.devices.length > 6 && (
              <text
                x={swX + 80}
                y={swY + 80}
                fontSize="9"
                fill="#9999b8"
                fontStyle="italic"
              >
                +{room.devices.length - 6} more...
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default function NetworkPage() {
  const toast = useToast();
  const [tab, setTab] = useState("monitor");
  const [devices, setDevices] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [logs, setLogs] = useState([]);
  const [secStats, setSecStats] = useState({});
  const [ipPool, setIpPool] = useState([]);
  const [selRoom, setSelRoom] = useState("");
  const [pinging, setPinging] = useState(false);
  const [pingResults, setPingResults] = useState({});
  const [loading, setLoading] = useState(true);

  // ── Filter state cho tab monitor ──
  const [filterRoom, setFilterRoom] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");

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

  const loadSecLogs = async () => {
    try {
      const [l, s] = await Promise.all([
        API.get("/network/security/logs?limit=30"),
        API.get("/network/security/stats"),
      ]);
      setLogs(l.data || []);
      setSecStats(s.data || {});
    } catch {}
  };

  const loadIPPool = async (roomId) => {
    if (!roomId) return;
    try {
      const res = await API.get(`/network/ippool/${roomId}`);
      setIpPool(res.data || []);
    } catch {
      toast.error("Không thể tải IP pool");
    }
  };

  useEffect(() => {
    load();
    loadSecLogs();
  }, []);
  useEffect(() => {
    if (selRoom) loadIPPool(selRoom);
  }, [selRoom]);

  const pingAll = async () => {
    setPinging(true);
    try {
      const res = await API.get("/network/ping/all");
      const map = {};
      res.data.results.forEach((r) => {
        map[r.device_id] = r;
      });
      setPingResults(map);
      toast.success(
        `Ping xong! ${res.data.online} online / ${res.data.offline} offline`,
      );
      load();
    } catch {
      toast.error("Ping thất bại");
    } finally {
      setPinging(false);
    }
  };

  const pingSingle = async (deviceId) => {
    try {
      const res = await API.get(`/network/ping/${deviceId}`);
      setPingResults((p) => ({ ...p, [deviceId]: res.data }));
    } catch {}
  };

  const assignIP = async (deviceId) => {
    try {
      const res = await API.post(`/network/ippool/assign/${deviceId}`);
      toast.success(res.data.message);
      load();
      if (selRoom) loadIPPool(selRoom);
    } catch (e) {
      toast.error(e.response?.data?.message || "Không thể gán IP");
    }
  };

  const releaseIP = async (deviceId) => {
    if (!confirm("Giải phóng IP của thiết bị này?")) return;
    try {
      const res = await API.post(`/network/ippool/release/${deviceId}`);
      toast.success(res.data.message);
      load();
      if (selRoom) loadIPPool(selRoom);
    } catch (e) {
      toast.error(e.response?.data?.message || "Không thể giải phóng IP");
    }
  };

  // ── Filtered devices ──
  const filtered = devices.filter(
    (d) =>
      (d.name?.toLowerCase().includes(search.toLowerCase()) || !search) &&
      (!filterRoom ||
        String(d.room_id) === String(filterRoom) ||
        String(d.room?.id) === String(filterRoom)) &&
      (!filterStatus || d.net_status === filterStatus),
  );

  // ── Stats (tính từ filtered) ──
  const counts = filtered.reduce((acc, d) => {
    acc[d.net_status || "offline"] = (acc[d.net_status || "offline"] || 0) + 1;
    return acc;
  }, {});
  const withIP = filtered.filter((d) => d.ip_address).length;

  const TABS = [
    { key: "monitor", label: "📡 Giám sát mạng" },
    { key: "topology", label: "🗺 Topology" },
    { key: "ippool", label: "🔢 IP Pool" },
    { key: "security", label: "🔐 Security Log" },
  ];

  return (
    <>
      <style>{styles}</style>
      <div className="page-header">
        <div className="page-title">
          <span>🌐</span> Quản lý mạng
        </div>
      </div>

      <div className="net-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`net-tab ${tab === t.key ? "active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Tab: Giám sát mạng ── */}
      {tab === "monitor" && (
        <>
          {/* Filter bar — giống DevicesPage */}
          <div
            style={{
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              marginBottom: 16,
              alignItems: "center",
            }}
          >
            {/* Search */}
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

            {/* Filter theo trạng thái mạng */}
            <select
              className="form-select"
              style={{ width: "auto", padding: "9px 36px 9px 12px" }}
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
              <option value="network_error">Lỗi mạng</option>
            </select>

            <div style={{ marginLeft: "auto" }}>
              <button
                className="btn btn-primary"
                onClick={pingAll}
                disabled={pinging}
              >
                {pinging ? (
                  <>
                    <span className="spinner spinner-sm" /> Đang ping...
                  </>
                ) : (
                  "📡 Ping tất cả"
                )}
              </button>
            </div>
          </div>

          {/* Summary badges — click để filter nhanh */}
          <div className="net-summary">
            {[
              { status: "online", label: "Online", color: "#1e8a50" },
              { status: "offline", label: "Offline", color: "#c0203a" },
              { status: "network_error", label: "Lỗi mạng", color: "#c06030" },
            ].map((s) => (
              <div
                key={s.status}
                className={`net-summary-badge ${filterStatus === s.status ? "active-filter" : ""}`}
                onClick={() =>
                  setFilterStatus(filterStatus === s.status ? "" : s.status)
                }
              >
                <div
                  className="net-summary-badge-dot"
                  style={{ background: s.color }}
                />
                <span
                  className="net-summary-badge-val"
                  style={{ color: s.color }}
                >
                  {counts[s.status] || 0}
                </span>
                <span className="net-summary-badge-lbl">{s.label}</span>
              </div>
            ))}
            <div className="net-summary-badge" style={{ cursor: "default" }}>
              <div
                className="net-summary-badge-dot"
                style={{ background: "var(--violet)" }}
              />
              <span
                className="net-summary-badge-val"
                style={{ color: "var(--violet)" }}
              >
                {withIP}
              </span>
              <span className="net-summary-badge-lbl">Có IP</span>
            </div>
          </div>

          {/* Device table */}
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            {loading ? (
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  padding: 40,
                }}
              >
                <div className="spinner" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <span style={{ fontSize: "3rem" }}>📡</span>
                <p>Không có thiết bị nào</p>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Thiết bị</th>
                      <th>IP Address</th>
                      <th>MAC Address</th>
                      <th>VLAN</th>
                      <th>Băng thông</th>
                      <th>Trạng thái mạng</th>
                      <th>Latency</th>
                      <th>Ping</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((d) => {
                      const pr = pingResults[d.id];
                      const netStatus = pr?.status || d.net_status || "offline";
                      return (
                        <tr key={d.id}>
                          <td>
                            <div
                              style={{
                                fontWeight: 600,
                                color: "var(--text-h)",
                              }}
                            >
                              {d.name}
                            </div>
                            <div
                              style={{
                                fontSize: ".76rem",
                                color: "var(--text-muted)",
                              }}
                            >
                              {d.room?.name || "—"}
                            </div>
                          </td>
                          <td
                            style={{
                              fontFamily: "monospace",
                              fontSize: ".85rem",
                            }}
                          >
                            {d.ip_address || (
                              <span style={{ color: "var(--text-muted)" }}>
                                —
                              </span>
                            )}
                          </td>
                          <td
                            style={{
                              fontFamily: "monospace",
                              fontSize: ".78rem",
                              color: "var(--text-muted)",
                            }}
                          >
                            {d.mac_address || "—"}
                          </td>
                          <td style={{ fontSize: ".83rem" }}>
                            {d.vlan_id ? (
                              <span className="badge badge-violet">
                                VLAN {d.vlan_id}
                              </span>
                            ) : (
                              <span style={{ color: "var(--text-muted)" }}>
                                —
                              </span>
                            )}
                          </td>
                          <td
                            style={{
                              fontSize: ".83rem",
                              color: "var(--text-muted)",
                            }}
                          >
                            {d.bandwidth || "—"}
                          </td>
                          <td>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                              }}
                            >
                              {netStatus === "online" && (
                                <span className="ping-pulse" />
                              )}
                              <span
                                className={`badge ${NET_STATUS_BADGE[netStatus] || "badge-gray"}`}
                              >
                                {NET_STATUS_LABEL[netStatus] || netStatus}
                              </span>
                            </div>
                          </td>
                          <td
                            style={{
                              fontSize: ".83rem",
                              fontFamily: "monospace",
                            }}
                          >
                            {pr?.latency ? `${pr.latency}ms` : "—"}
                          </td>
                          <td>
                            {d.ip_address ? (
                              <button
                                className="ping-btn"
                                onClick={() => pingSingle(d.id)}
                              >
                                📡 Ping
                              </button>
                            ) : (
                              <span
                                style={{
                                  fontSize: ".76rem",
                                  color: "var(--text-muted)",
                                }}
                              >
                                Chưa có IP
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Tab: Topology ── */}
      {tab === "topology" && (
        <div className="topology-canvas">
          <div className="topo-header">
            <span>🗺 Sơ đồ mạng phòng thực hành</span>
            <div className="topo-legend">
              {[
                ["#1e8a50", "Online"],
                ["#9999b8", "Offline"],
                ["#c06030", "Lỗi mạng"],
              ].map(([c, l]) => (
                <div key={l} className="topo-legend-item">
                  <div className="topo-legend-dot" style={{ background: c }} />
                  {l}
                </div>
              ))}
            </div>
          </div>
          <div style={{ padding: 20, overflowX: "auto" }}>
            {loading ? (
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  padding: 60,
                }}
              >
                <div className="spinner" />
              </div>
            ) : (
              <NetworkTopology devices={devices} rooms={rooms} />
            )}
          </div>
        </div>
      )}

      {/* ── Tab: IP Pool ── */}
      {tab === "ippool" && (
        <>
          <div
            style={{
              display: "flex",
              gap: 12,
              marginBottom: 20,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <select
              className="form-select"
              style={{ width: "auto", minWidth: 200 }}
              value={selRoom}
              onChange={(e) => setSelRoom(e.target.value)}
            >
              <option value="">-- Chọn phòng để xem IP Pool --</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} {r.subnet ? `(${r.subnet})` : ""}
                </option>
              ))}
            </select>
            {selRoom && (
              <div style={{ fontSize: ".85rem", color: "var(--text-muted)" }}>
                🟢 {ipPool.filter((p) => !p.is_assigned).length} IP trống
                &nbsp;/&nbsp; 🔵 {ipPool.filter((p) => p.is_assigned).length} đã
                dùng &nbsp;/&nbsp; 📊 Tổng {ipPool.length} IP
              </div>
            )}
          </div>
          {selRoom && (
            <>
              <div className="card" style={{ marginBottom: 20 }}>
                <div
                  style={{
                    fontFamily: "var(--font-display)",
                    fontWeight: 800,
                    color: "var(--text-h)",
                    marginBottom: 16,
                  }}
                >
                  🔢 IP Pool
                </div>
                {ipPool.length === 0 ? (
                  <div className="empty-state">
                    <p>Chưa có IP nào trong pool này</p>
                  </div>
                ) : (
                  <div className="ip-grid">
                    {ipPool.map((ip) => (
                      <div
                        key={ip.ip_id}
                        className={`ip-cell ${ip.is_assigned ? "assigned" : "free"}`}
                      >
                        {ip.ip_address}
                        {ip.is_assigned && (
                          <div className="ip-cell-device">
                            {ip.device_name || "Đã dùng"}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                <div
                  style={{
                    padding: "16px 20px",
                    borderBottom: "1px solid var(--border)",
                    fontFamily: "var(--font-display)",
                    fontWeight: 800,
                    color: "var(--text-h)",
                  }}
                >
                  💻 Quản lý IP thiết bị trong phòng
                </div>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Thiết bị</th>
                      <th>IP hiện tại</th>
                      <th>MAC</th>
                      <th>Trạng thái</th>
                      <th style={{ textAlign: "right" }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {devices
                      .filter(
                        (d) =>
                          String(d.room_id) === String(selRoom) ||
                          String(d.room?.id) === String(selRoom),
                      )
                      .map((d) => (
                        <tr key={d.id}>
                          <td
                            style={{ fontWeight: 600, color: "var(--text-h)" }}
                          >
                            {d.name}
                          </td>
                          <td
                            style={{
                              fontFamily: "monospace",
                              fontSize: ".85rem",
                            }}
                          >
                            {d.ip_address ? (
                              <span
                                style={{
                                  color: "var(--violet)",
                                  fontWeight: 600,
                                }}
                              >
                                {d.ip_address}
                              </span>
                            ) : (
                              <span style={{ color: "var(--text-muted)" }}>
                                Chưa có
                              </span>
                            )}
                          </td>
                          <td
                            style={{
                              fontFamily: "monospace",
                              fontSize: ".78rem",
                              color: "var(--text-muted)",
                            }}
                          >
                            {d.mac_address || "—"}
                          </td>
                          <td>
                            <span
                              className={`badge ${NET_STATUS_BADGE[d.net_status] || "badge-gray"}`}
                            >
                              {NET_STATUS_LABEL[d.net_status] || "Offline"}
                            </span>
                          </td>
                          <td>
                            <div
                              style={{
                                display: "flex",
                                gap: 6,
                                justifyContent: "flex-end",
                              }}
                            >
                              {!d.ip_address ? (
                                <button
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => assignIP(d.id)}
                                >
                                  🎯 Gán IP tự động
                                </button>
                              ) : (
                                <button
                                  className="btn btn-danger btn-sm"
                                  onClick={() => releaseIP(d.id)}
                                >
                                  🔓 Giải phóng IP
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {/* ── Tab: Security Log ── */}
      {tab === "security" && (
        <>
          <div className="net-stats" style={{ marginBottom: 20 }}>
            {[
              {
                label: "Đăng nhập thành công",
                val: secStats.login_success || 0,
                color: "#1e8a50",
              },
              {
                label: "Đăng nhập thất bại",
                val: secStats.login_failed || 0,
                color: "#c0203a",
              },
              {
                label: "IP khác nhau",
                val: secStats.unique_ips || 0,
                color: "#3a7ab8",
              },
              {
                label: "Người dùng",
                val: secStats.unique_users || 0,
                color: "var(--violet)",
              },
            ].map((s) => (
              <div
                key={s.label}
                className="net-stat-card"
                style={{ cursor: "default" }}
              >
                <div className="net-stat-dot" style={{ background: s.color }} />
                <div>
                  <div className="net-stat-val" style={{ color: s.color }}>
                    {s.val}
                  </div>
                  <div className="net-stat-lbl">{s.label} (24h)</div>
                </div>
              </div>
            ))}
          </div>
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div
              style={{
                padding: "16px 20px 14px",
                borderBottom: "1px solid var(--border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 800,
                  color: "var(--text-h)",
                }}
              >
                🔐 Lịch sử bảo mật
              </span>
              <button className="btn btn-ghost btn-sm" onClick={loadSecLogs}>
                🔄 Refresh
              </button>
            </div>
            {logs.length === 0 ? (
              <div className="empty-state">
                <p>Chưa có log nào</p>
              </div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Người dùng</th>
                    <th>IP Address</th>
                    <th>Hành động</th>
                    <th>User Agent</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.log_id}>
                      <td
                        style={{
                          fontSize: ".8rem",
                          color: "var(--text-muted)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {new Date(l.created_at).toLocaleString("vi-VN")}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: ".85rem" }}>
                          {l.user_name || "—"}
                        </div>
                        <div
                          style={{
                            fontSize: ".76rem",
                            color: "var(--text-muted)",
                          }}
                        >
                          {l.email}
                        </div>
                      </td>
                      <td
                        style={{ fontFamily: "monospace", fontSize: ".83rem" }}
                      >
                        {l.ip_address}
                      </td>
                      <td>
                        <span
                          className={`badge ${LOG_BADGE[l.action] || "badge-gray"}`}
                        >
                          {LOG_LABEL[l.action] || l.action}
                        </span>
                      </td>
                      <td
                        style={{
                          fontSize: ".75rem",
                          color: "var(--text-muted)",
                          maxWidth: 200,
                        }}
                      >
                        <div
                          style={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {l.user_agent || "—"}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </>
  );
}
