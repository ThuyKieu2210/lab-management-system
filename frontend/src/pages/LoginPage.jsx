import { useState } from "react"
import { useAuth } from "../context/AuthContext"
import { useToast } from "../context/ToastContext"

const styles = `
  .login-root {
    min-height: 100vh;
    display: grid;
    grid-template-columns: 1fr 1fr;
    font-family: var(--font-body);
  }
  @media (max-width: 860px) { .login-root { grid-template-columns: 1fr; } .login-art { display: none !important; } }

  /* Left art panel */
  .login-art {
    background: var(--sidebar-bg);
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    padding: 48px;
    position: relative; overflow: hidden;
  }
  .login-art-blobs { position: absolute; inset: 0; pointer-events: none; }
  .login-art-blobs circle, .login-art-blobs ellipse { opacity: .12; }
  .login-art-content { position: relative; z-index: 1; text-align: center; }
  .art-logo {
    width: 72px; height: 72px; border-radius: 22px;
    background: linear-gradient(135deg, var(--violet), var(--lavender));
    display: flex; align-items: center; justify-content: center;
    margin: 0 auto 24px;
    box-shadow: 0 8px 32px rgba(108,126,225,.5);
  }
  .art-logo svg { fill: white; width: 36px; height: 36px; }
  .art-title {
    font-family: var(--font-display);
    font-size: 2rem; font-weight: 900; color: white;
    margin-bottom: 10px;
  }
  .art-desc { font-size: .95rem; color: rgba(255,255,255,.45); line-height: 1.7; max-width: 320px; }
  .art-pills { display: flex; gap: 8px; justify-content: center; margin-top: 32px; flex-wrap: wrap; }
  .art-pill {
    padding: 6px 14px; border-radius: 99px;
    font-family: var(--font-display); font-size: .78rem; font-weight: 700;
    border: 1px solid; display: flex; align-items: center; gap: 6px;
  }

  /* Right form panel */
  .login-form-panel {
    display: flex; align-items: center; justify-content: center;
    background: var(--bg);
    padding: 40px 24px;
  }
  .login-box {
    width: 100%; max-width: 420px;
    background: white;
    border-radius: var(--radius-lg);
    border: 1px solid var(--border);
    box-shadow: var(--shadow-lg);
    padding: 40px 36px;
    animation: slideUp .4s cubic-bezier(.22,1,.36,1);
  }
  .login-box-title {
    font-family: var(--font-display);
    font-size: 1.5rem; font-weight: 900;
    color: var(--text-h); margin-bottom: 4px;
  }
  .login-box-sub { font-size: .88rem; color: var(--text-muted); margin-bottom: 28px; }

  .tab-pills { display: flex; gap: 4px; background: var(--bg); border-radius: 11px; padding: 4px; margin-bottom: 26px; }
  .tab-pill {
    flex: 1; padding: 9px; text-align: center; border: none; background: transparent;
    border-radius: 8px; cursor: pointer;
    font-family: var(--font-display); font-size: .84rem; font-weight: 700;
    color: var(--text-muted); transition: all .2s;
  }
  .tab-pill.active { background: white; color: var(--violet); box-shadow: 0 2px 8px rgba(108,126,225,.15); }

  .input-group { position: relative; }
  .input-group .form-input { padding-left: 42px; }
  .input-group-icon {
    position: absolute; left: 13px; top: 50%; transform: translateY(-50%);
    color: var(--text-muted); pointer-events: none; display: flex;
  }
  .input-group .eye-btn {
    position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
    background: none; border: none; cursor: pointer;
    color: var(--text-muted); padding: 3px; border-radius: 5px;
    transition: color .2s;
  }
  .input-group .eye-btn:hover { color: var(--violet); }

  .error-bar {
    background: #fdeef0; border: 1px solid #f5b8c0;
    color: #b8203a; border-radius: var(--radius-sm);
    padding: 10px 14px; font-size: .85rem; font-weight: 600;
    margin-bottom: 16px;
  }
`

const IcUser = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>
const IcMail = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
const IcLock = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
const IcEye  = ({off}) => off
  ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
  : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>

export default function LoginPage({ onLogin }) {
  const { login, register } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState("login")
  const [loading, setLoading] = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState("")

  // Login state
  const [email, setEmail]       = useState("")
  const [password, setPassword] = useState("")

  // Register state
  const [regName,     setRegName]     = useState("")
  const [regEmail,    setRegEmail]    = useState("")
  const [regPassword, setRegPassword] = useState("")
  const [regRole,     setRegRole]     = useState("student")

  const handleLogin = async () => {
    setError("")
    if (!email || !password) { setError("Vui lòng nhập đầy đủ thông tin"); return }
    setLoading(true)
    try {
      const u = await login(email, password)
      toast.success(`Chào mừng ${u.name}!`)
      onLogin()
    } catch (e) {
      setError(e.response?.data?.message || "Sai email hoặc mật khẩu")
    } finally { setLoading(false) }
  }

  const handleRegister = async () => {
    setError("")
    if (!regName || !regEmail || !regPassword) { setError("Vui lòng nhập đầy đủ thông tin"); return }
    setLoading(true)
    try {
      await register({ name: regName, email: regEmail, password: regPassword, role: regRole })
      toast.success("Đăng ký thành công! Hãy đăng nhập.")
      setTab("login"); setEmail(regEmail)
    } catch (e) {
      setError(e.response?.data?.message || "Đăng ký thất bại")
    } finally { setLoading(false) }
  }

  return (
    <>
      <style>{styles}</style>
      <div className="login-root">
        {/* Art panel */}
        <div className="login-art">
          <svg className="login-art-blobs" viewBox="0 0 600 700" xmlns="http://www.w3.org/2000/svg" style={{position:"absolute",inset:0,width:"100%",height:"100%"}}>
            <circle cx="80"  cy="120" r="160" fill="#6C7EE1"/>
            <circle cx="520" cy="600" r="200" fill="#C688EB"/>
            <ellipse cx="300" cy="350" rx="180" ry="120" fill="#92B9E3"/>
            <circle cx="500" cy="100" r="80"  fill="#FBA2D0"/>
          </svg>
          <div className="login-art-content">
            <div className="art-logo">
              <svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
            </div>
            <div className="art-title">LabSystem</div>
            <div className="art-desc">Hệ thống quản lý phòng thực hành — đặt phòng, quản lý thiết bị, báo lỗi, phân quyền.</div>
            <div className="art-pills">
              {[["🏫","Quản lý phòng","#6C7EE1"],["💻","Thiết bị","#92B9E3"],["📅","Đặt phòng","#FBA2D0"],["🔔","Báo lỗi","#C688EB"]].map(([ico,lbl,clr]) => (
                <div key={lbl} className="art-pill" style={{color:clr, borderColor: clr+"55"}}>{ico} {lbl}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Form panel */}
        <div className="login-form-panel">
          <div className="login-box">
            <div className="login-box-title">{tab === "login" ? "Đăng nhập 👋" : "Tạo tài khoản ✨"}</div>
            <div className="login-box-sub">{tab === "login" ? "Nhập thông tin để truy cập hệ thống" : "Đăng ký tài khoản mới"}</div>

            <div className="tab-pills">
              <button className={`tab-pill ${tab === "login" ? "active" : ""}`} onClick={() => { setTab("login"); setError("") }}>Đăng nhập</button>
              <button className={`tab-pill ${tab === "register" ? "active" : ""}`} onClick={() => { setTab("register"); setError("") }}>Đăng ký</button>
            </div>

            {error && <div className="error-bar">⚠️ {error}</div>}

            {tab === "login" ? (
              <>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <div className="input-group">
                    <span className="input-group-icon"><IcMail/></span>
                    <input className="form-input" type="email" placeholder="email@example.com" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && handleLogin()} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Mật khẩu</label>
                  <div className="input-group">
                    <span className="input-group-icon"><IcLock/></span>
                    <input className="form-input" type={showPwd ? "text" : "password"} placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleLogin()} />
                    <button className="eye-btn" onClick={() => setShowPwd(p => !p)}><IcEye off={showPwd}/></button>
                  </div>
                </div>
                <button className="btn btn-primary" style={{width:"100%",marginTop:4}} onClick={handleLogin} disabled={loading}>
                  {loading ? <><span className="spinner spinner-sm"/>  Đang đăng nhập...</> : "Đăng nhập"}
                </button>
              </>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">Họ và tên</label>
                  <div className="input-group">
                    <span className="input-group-icon"><IcUser/></span>
                    <input className="form-input" placeholder="Nguyễn Văn A" value={regName} onChange={e => setRegName(e.target.value)} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <div className="input-group">
                    <span className="input-group-icon"><IcMail/></span>
                    <input className="form-input" type="email" placeholder="email@example.com" value={regEmail} onChange={e => setRegEmail(e.target.value)} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Mật khẩu</label>
                  <div className="input-group">
                    <span className="input-group-icon"><IcLock/></span>
                    <input className="form-input" type={showPwd ? "text" : "password"} placeholder="Tối thiểu 6 ký tự" value={regPassword} onChange={e => setRegPassword(e.target.value)} />
                    <button className="eye-btn" onClick={() => setShowPwd(p => !p)}><IcEye off={showPwd}/></button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Vai trò</label>
                  <select className="form-select" value={regRole} onChange={e => setRegRole(e.target.value)}>
                    <option value="student">Sinh viên</option>
                    <option value="lecturer">Giảng viên</option>
                  </select>
                </div>
                <button className="btn btn-primary" style={{width:"100%",marginTop:4}} onClick={handleRegister} disabled={loading}>
                  {loading ? <><span className="spinner spinner-sm"/>  Đang đăng ký...</> : "Tạo tài khoản"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  )
}