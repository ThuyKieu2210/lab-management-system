import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import Sidebar from "./components/Sidebar";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import UsersPage from "./pages/UsersPage";
import RoomsPage from "./pages/RoomsPage";
import DevicesPage from "./pages/DevicesPage";
import BookingPage from "./pages/BookingPage";
import ReportsPage from "./pages/ReportsPage";
import NetworkPage from "./pages/NetworkPage";
import "./styles/global.css";

const layoutStyles = `
  .app-layout { display: flex; min-height: 100vh; }
  .app-main {
    margin-left: var(--sidebar-w);
    flex: 1; min-height: 100vh;
    padding: 32px 32px 40px;
  }
  @media (max-width: 768px) { .app-main { margin-left: 0; padding: 20px 16px; } }
  .page-fade { animation: fadeSlide .3s ease both; }
  .not-found {
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    min-height: 60vh; gap: 16px; text-align: center;
  }
  .not-found-code {
    font-family: var(--font-display);
    font-size: 5rem; font-weight: 900;
    background: linear-gradient(135deg, var(--violet), var(--lavender));
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    line-height: 1;
  }
  .not-found-msg { font-size: 1.1rem; color: var(--text-muted); }
`;

function NotFoundPage({ onNavigate }) {
  return (
    <div className="not-found">
      <div className="not-found-code">404</div>
      <div className="not-found-msg">Trang bạn tìm không tồn tại</div>
      <button
        className="btn btn-primary"
        onClick={() => onNavigate("dashboard")}
      >
        🏠 Về Dashboard
      </button>
    </div>
  );
}

function PrivateRoute({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role))
    return <Navigate to="/dashboard" replace />;
  return children;
}

function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  return (
    <>
      <style>{layoutStyles}</style>
      <div className="app-layout">
        <Sidebar onNavigate={(page) => navigate("/" + page)} />
        <main className="app-main">
          <div className="page-fade" key={location.pathname}>
            <Routes>
              <Route
                path="/dashboard"
                element={
                  <DashboardPage onNavigate={(p) => navigate("/" + p)} />
                }
              />
              <Route
                path="/users"
                element={
                  <PrivateRoute roles={["admin"]}>
                    <UsersPage />
                  </PrivateRoute>
                }
              />
              <Route path="/rooms" element={<RoomsPage />} />
              <Route path="/devices" element={<DevicesPage />} />
              <Route
                path="/booking"
                element={
                  <PrivateRoute roles={["admin", "lecturer"]}>
                    <BookingPage />
                  </PrivateRoute>
                }
              />
              <Route path="/reports" element={<ReportsPage />} />
              {/* ── NETWORK — phải nằm TRONG <Routes> ── */}
              <Route
                path="/network"
                element={
                  <PrivateRoute roles={["admin"]}>
                    <NetworkPage />
                  </PrivateRoute>
                }
              />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route
                path="*"
                element={<NotFoundPage onNavigate={(p) => navigate("/" + p)} />}
              />
            </Routes>
          </div>
        </main>
      </div>
    </>
  );
}

function AppInner() {
  const { user, loading } = useAuth();

  if (loading)
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
        }}
      >
        <div className="spinner" style={{ width: 48, height: 48 }} />
      </div>
    );

  return (
    <Routes>
      <Route
        path="/login"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <LoginPage onLogin={() => {}} />
          )
        }
      />
      <Route path="/*" element={<AppLayout />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppInner />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
