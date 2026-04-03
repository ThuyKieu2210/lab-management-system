import { createContext, useContext, useState, useEffect } from "react";
import API from "../api/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    if (stored && token) {
      try {
        setUser(JSON.parse(stored));
      } catch {}
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const res = await API.post("/auth/login", { email, password });
    const { token, user: u } = res.data;
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(u));
    
    // Luôn tạo mới Mock IP cho việc test từ IP thiết bị thật
    if (u.role !== "admin") {
      try {
        const dRes = await API.get("/devices", { headers: { Authorization: `Bearer ${token}` }});
        const activeDevs = (dRes.data?.devices || dRes.data || []).filter(d => d.ip_address && d.status !== 'broken');
        if (activeDevs.length > 0) {
          const lucky = activeDevs[Math.floor(Math.random() * activeDevs.length)];
          localStorage.setItem("mock_ip", lucky.ip_address);
        } else {
          localStorage.setItem("mock_ip", `192.168.2.${Math.floor(Math.random() * 200) + 10}`);
        }
      } catch {
        localStorage.setItem("mock_ip", `192.168.2.${Math.floor(Math.random() * 200) + 10}`);
      }
    }
    
    setUser(u);
    return u;
  };

  const register = async (data) => {
    const res = await API.post("/auth/register", data);
    return res.data;
  };

  const logout = async () => {
    try {
      // Gọi API để blacklist token trên server
      await API.post("/auth/logout");
    } catch {
      // Dù server lỗi vẫn logout phía client
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setUser(null);
    }
  };

  const isAdmin = () => user?.role === "admin";
  const isGiangVien = () => user?.role === "lecturer";
  const isSinhVien = () => user?.role === "student";
  const hasRole = (...roles) => roles.includes(user?.role);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAdmin,
        isGiangVien,
        isSinhVien,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
