import axios from "axios"

const API = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
})

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token")
  if (token) config.headers.Authorization = `Bearer ${token}`
  
  const mockIp = localStorage.getItem("mock_ip")
  if (mockIp) config.headers["x-mock-ip"] = mockIp
  
  return config
})

API.interceptors.response.use(
  (res) => res,
  (err) => {
    // Không đá văng (reload) nếu đây là request login (để login báo lỗi sai pass)
    if (err.response?.status === 401 && !err.config?.url?.includes('/login')) {
      localStorage.removeItem("token")
      localStorage.removeItem("user")
      window.location.href = "/login"
    }
    
    if (err.response?.status === 403 && err.response?.data?.error === "NETWORK_BLOCKED") {
      window.dispatchEvent(new Event("network_blocked"));
    }
    
    return Promise.reject(err)
  }
)

export default API