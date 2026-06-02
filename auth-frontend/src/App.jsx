import { useState, useEffect } from "react";

const API = "/api";
const SESSION_KEY = "auth-app-session";

function authHeaders(token, extraHeaders = {}) {
  return token
    ? { ...extraHeaders, Authorization: `Bearer ${token}` }
    : extraHeaders;
}

async function readResponse(res) {
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return res.json();
  }
  return res.text();
}

function getErrorMessage(data, fallback) {
  if (typeof data === "string" && data.trim()) return data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  return fallback;
}

function loadSession() {
  try {
    const saved = localStorage.getItem(SESSION_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600&family=Syne:wght@700;800&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Space Grotesk', sans-serif; }
  :root {
    --bg: #0a0a0f;
    --surface: #13131a;
    --surface2: #1c1c27;
    --border: #2a2a3d;
    --accent: #6c63ff;
    --accent2: #ff6584;
    --text: #f0f0ff;
    --muted: #8888aa;
    --success: #4ade80;
    --danger: #f87171;
    --warning: #fbbf24;
  }
`;

function inject(css) {
  if (typeof document !== "undefined") {
    const s = document.createElement("style");
    s.textContent = css;
    document.head.appendChild(s);
  }
}
inject(styles);

// ───── tiny UI components ─────

function Btn({ children, onClick, variant = "primary", disabled, style }) {
  const base = {
    padding: "10px 22px",
    borderRadius: 10,
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 600,
    fontSize: 14,
    cursor: disabled ? "not-allowed" : "pointer",
    border: "none",
    transition: "all .18s",
    opacity: disabled ? 0.5 : 1,
    ...style,
  };
  const variants = {
    primary: { background: "var(--accent)", color: "#fff" },
    danger:  { background: "var(--danger)", color: "#fff" },
    ghost:   { background: "transparent", color: "var(--muted)", border: "1.5px solid var(--border)" },
  };
  return (
    <button style={{ ...base, ...variants[variant] }} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

function Input({ label, type = "text", value, onChange, placeholder }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {label && <label style={{ display: "block", fontSize: 13, color: "var(--muted)", marginBottom: 6, fontWeight: 500 }}>{label}</label>}
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: "100%",
          padding: "11px 14px",
          background: "var(--surface2)",
          border: "1.5px solid var(--border)",
          borderRadius: 10,
          color: "var(--text)",
          fontSize: 14,
          fontFamily: "'Space Grotesk', sans-serif",
          outline: "none",
        }}
      />
    </div>
  );
}

function Alert({ type, msg }) {
  if (!msg) return null;
  const colors = { success: "#4ade80", error: "#f87171", info: "#818cf8" };
  return (
    <div style={{
      padding: "10px 14px",
      borderRadius: 8,
      background: "var(--surface2)",
      borderLeft: `3px solid ${colors[type] || colors.info}`,
      color: colors[type] || colors.info,
      fontSize: 13,
      marginBottom: 16,
    }}>
      {msg}
    </div>
  );
}

function Card({ children, style }) {
  return (
    <div style={{
      background: "var(--surface)",
      border: "1.5px solid var(--border)",
      borderRadius: 16,
      padding: "32px",
      ...style,
    }}>
      {children}
    </div>
  );
}

function Tag({ children, color = "var(--accent)" }) {
  return (
    <span style={{
      background: color + "22",
      color,
      border: `1px solid ${color}44`,
      borderRadius: 6,
      padding: "2px 10px",
      fontSize: 12,
      fontWeight: 600,
    }}>
      {children}
    </span>
  );
}

// ───── Navbar ─────
function Navbar({ user, onLogout, setPage }) {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "16px 32px",
      background: "var(--surface)",
      borderBottom: "1.5px solid var(--border)",
      position: "sticky",
      top: 0,
      zIndex: 10,
    }}>
      <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 20, color: "var(--accent)", letterSpacing: 1 }}>
        AuthApp
      </span>
      {user && (
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <Btn variant="ghost" onClick={() => setPage("profile")} style={{ padding: "8px 16px" }}>Profile</Btn>
          {user.role?.includes("ADMIN") && (
            <Btn variant="ghost" onClick={() => setPage("admin")} style={{ padding: "8px 16px" }}>Admin</Btn>
          )}
          <Btn variant="danger" onClick={onLogout} style={{ padding: "8px 16px" }}>Logout</Btn>
        </div>
      )}
    </div>
  );
}

// ───── Login Page ─────
function LoginPage({ onLogin, switchToRegister }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!username || !password) { setAlert({ type: "error", msg: "Sab fields bharo!" }); return; }
    setLoading(true);
    setAlert(null);
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await readResponse(res);
      if (res.ok) {
        const session = { ...data, username };
        setAlert({ type: "success", msg: data.message || `Welcome ${username}!` });
        setTimeout(() => onLogin(session), 700);
      } else {
        setAlert({ type: "error", msg: getErrorMessage(data, "Login failed!") });
      }
    } catch {
      setAlert({ type: "error", msg: "Server se connect nahi ho pa raha!" });
    }
    setLoading(false);
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: 420, padding: 24 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <h1 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 36, color: "var(--text)", letterSpacing: -1 }}>
           👋Welcome👋
          </h1>
          <p style={{ color: "var(--muted)", marginTop: 8 }}>Login To Your Account</p>
        </div>
        <Card>
          <Alert {...(alert || {})} />
          <Input label="Username" value={username} onChange={setUsername} placeholder="Username" />
          <Input label="Password" type="password" value={password} onChange={setPassword} placeholder="••••••••" />
          <Btn onClick={handleSubmit} disabled={loading} style={{ width: "100%", marginTop: 8 }}>
            {loading ? "Logging in........" : "Login"}
          </Btn>
          <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "var(--muted)" }}>
            Don't have Account?{" "}
            <span onClick={switchToRegister} style={{ color: "var(--accent)", cursor: "pointer", fontWeight: 600 }}>
              Register Here
            </span>
          </p>
        </Card>
      </div>
    </div>
  );
}

// ───── Register Page ─────
function RegisterPage({ switchToLogin }) {
  const [form, setForm] = useState({ username: "", email: "", password: "", confirmPassword: "" });
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(false);

  function set(key) { return val => setForm(f => ({ ...f, [key]: val })); }

  async function handleSubmit() {
    const { username, email, password, confirmPassword } = form;
    if (!username || !email || !password || !confirmPassword) {
      setAlert({ type: "error", msg: "Sab fields bharo!" }); return;
    }
    if (password !== confirmPassword) {
      setAlert({ type: "error", msg: "Passwords match nahi kar rahe!" }); return;
    }
    setLoading(true);
    setAlert(null);
    try {
      const res = await fetch(`${API}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.text();
      if (res.ok) {
        setAlert({ type: "success", msg: data });
        setForm({ username: "", email: "", password: "", confirmPassword: "" });
      } else {
        setAlert({ type: "error", msg: data });
      }
    } catch {
      setAlert({ type: "error", msg: "Server se connect nahi ho pa raha!" });
    }
    setLoading(false);
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: 440, padding: 24 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <h1 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 36, color: "var(--text)", letterSpacing: -1 }}>
            Join Us 🚀
          </h1>
          <p style={{ color: "var(--muted)", marginTop: 8 }}>Create New Account</p>
        </div>
        <Card>
          <Alert {...(alert || {})} />
          <Input label="Username" value={form.username} onChange={set("username")} placeholder="cool_username" />
          <Input label="Email" type="email" value={form.email} onChange={set("email")} placeholder="yourname@example.com" />
          <Input label="Password" type="password" value={form.password} onChange={set("password")} placeholder="••••••••" />
          <Input label="Confirm Password" type="password" value={form.confirmPassword} onChange={set("confirmPassword")} placeholder="••••••••" />
          <Btn onClick={handleSubmit} disabled={loading} style={{ width: "100%", marginTop: 8 }}>
            {loading ? "Registration is in progress..." : "Register "}
          </Btn>
          <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "var(--muted)" }}>
            Have Account?{" "}
            <span onClick={switchToLogin} style={{ color: "var(--accent)", cursor: "pointer", fontWeight: 600 }}>
              Login
            </span>
          </p>
        </Card>
      </div>
    </div>
  );
}

// ───── Profile Page ─────
function ProfilePage({ user }) {
  const initials = user?.username?.slice(0, 2).toUpperCase() || "??";
  const isAdmin = user?.role?.includes("ADMIN");

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", padding: "48px 24px" }}>
      <div style={{ maxWidth: 500, margin: "0 auto" }}>
        <h2 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, color: "var(--text)", fontSize: 28, marginBottom: 32 }}>
          Mera Profile
        </h2>
        <Card>
          <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 28 }}>
            <div style={{
              width: 64, height: 64, borderRadius: "50%",
              background: "linear-gradient(135deg, var(--accent), var(--accent2))",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 22, color: "#fff",
            }}>
              {initials}
            </div>
            <div>
              <p style={{ fontWeight: 600, fontSize: 20, color: "var(--text)" }}>{user?.username}</p>
              <Tag color={isAdmin ? "var(--warning)" : "var(--accent)"}>
                {isAdmin ? "👑 Admin" : "👤 User"}
              </Tag>
            </div>
          </div>
          <div style={{ borderTop: "1.5px solid var(--border)", paddingTop: 20, display: "flex", flexDirection: "column", gap: 14 }}>
            <Row label="Username" value={user?.username} />
            <Row label="Role" value={user?.role} />
            <Row label="Token" value={user?.token ? `${user.token.slice(0, 16)}...` : "N/A"} />
          </div>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ color: "var(--muted)", fontSize: 13 }}>{label}</span>
      <span style={{ color: "var(--text)", fontSize: 14, fontWeight: 500 }}>{value}</span>
    </div>
  );
}

// ───── Admin Page ─────
function AdminPage({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [bulkDeleting, setBulkDeleting] = useState(null);

  async function fetchUsers() {
    setLoading(true);
    setAlert(null);
    if (!currentUser?.token) {
      setUsers([]);
      setAlert({ type: "error", msg: "Login token missing hai. Dobara login karo." });
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`${API}/admin/users`, {
        headers: authHeaders(currentUser.token),
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(Array.isArray(data) ? data : []);
      } else {
        const data = await readResponse(res);
        setAlert({ type: "error", msg: getErrorMessage(data, "Users load nahi hue. Admin access chahiye!") });
      }
    } catch {
      setAlert({ type: "error", msg: "Server se connect nahi ho pa raha!" });
    }
    setLoading(false);
  }

  async function deleteUser(id, username) {
    if (!id) {
      setAlert({ type: "error", msg: "User id missing hai, delete nahi ho sakta!" });
      return;
    }
    if (username === currentUser?.username) {
      setAlert({ type: "error", msg: "Apna admin account yahan se delete nahi kar sakte." });
      return;
    }
    if (!confirm(`"${username}" ko delete karna chahte ho?`)) return;
    setDeletingId(id);
    setAlert(null);
    try {
      const res = await fetch(`${API}/admin/users/${id}`, {
        method: "DELETE",
        headers: authHeaders(currentUser?.token),
      });
      if (res.ok) {
        setAlert({ type: "success", msg: `${username} delete ho gaya!` });
        setUsers(prevUsers => prevUsers.filter(user => user.id !== id));
      } else {
        const data = await readResponse(res);
        setAlert({ type: "error", msg: getErrorMessage(data, "Delete nahi hua!") });
      }
    } catch (error) {
      console.error(error);
      setAlert({ type: "error", msg: "Server error!" });
    } finally {
      setDeletingId(null);
    }
  }

  async function deleteUsersByStatus(status) {
    const label = status === "verified" ? "verified" : "unverified";
    if (!currentUser?.token) {
      setAlert({ type: "error", msg: "Login token missing hai. Dobara login karo." });
      return;
    }
    if (!confirm(`All ${label} users delete karna chahte ho?`)) return;

    setBulkDeleting(status);
    setAlert(null);
    try {
      const res = await fetch(`${API}/admin/users/${status}`, {
        method: "DELETE",
        headers: authHeaders(currentUser.token),
      });
      const data = await readResponse(res);

      if (res.ok) {
        const countText = data?.deletedCount !== undefined ? ` (${data.deletedCount} users)` : "";
        await fetchUsers();
        setAlert({
          type: "success",
          msg: getErrorMessage(data, `${label} users delete ho gaye!`) + countText,
        });
      } else {
        setAlert({ type: "error", msg: getErrorMessage(data, `${label} users delete nahi hue!`) });
      }
    } catch (error) {
      console.error(error);
      setAlert({ type: "error", msg: "Server error!" });
    } finally {
      setBulkDeleting(null);
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  useEffect(() => { fetchUsers(); }, [currentUser?.token]);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", padding: "48px 24px" }}>
      <div style={{ maxWidth: 780, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
          <h2 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, color: "var(--text)", fontSize: 28 }}>
            👑 Admin Panel
          </h2>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
            <Btn
              variant="ghost"
              onClick={() => deleteUsersByStatus("verified")}
              disabled={loading || bulkDeleting}
              style={{ fontSize: 13 }}
            >
              {bulkDeleting === "verified" ? "Deleting..." : "Delete Verified"}
            </Btn>
            <Btn
              variant="ghost"
              onClick={() => deleteUsersByStatus("unverified")}
              disabled={loading || bulkDeleting}
              style={{ fontSize: 13 }}
            >
              {bulkDeleting === "unverified" ? "Deleting..." : "Delete Unverified"}
            </Btn>
            <Btn variant="ghost" onClick={fetchUsers} disabled={loading || bulkDeleting} style={{ fontSize: 13 }}>Refresh</Btn>
          </div>
        </div>

        <Alert {...(alert || {})} />

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16, marginBottom: 32 }}>
          <StatCard label="Total Users" value={users.length} />
          <StatCard label="Admins" value={users.filter(u => u.role?.includes("ADMIN")).length} color="var(--warning)" />
          <StatCard label="Verified" value={users.filter(u => u.enabled).length} color="var(--success)" />
        </div>

        {loading ? (
          <p style={{ color: "var(--muted)", textAlign: "center", padding: 40 }}>Load ho raha hai...</p>
        ) : (
          <Card style={{ padding: 0, overflow: "hidden" }}>
            {users.length === 0 ? (
              <p style={{ color: "var(--muted)", textAlign: "center", padding: 40 }}>Koi user nahi mila</p>
            ) : (
              users.map((u, i) => (
                <div key={u.id} style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "14px 20px",
                  borderBottom: i < users.length - 1 ? "1px solid var(--border)" : "none",
                  transition: "background .15s",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{
                      width: 38, height: 38, borderRadius: "50%",
                      background: u.role?.includes("ADMIN") ? "#fbbf2433" : "#6c63ff33",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 13, fontWeight: 700,
                      color: u.role?.includes("ADMIN") ? "var(--warning)" : "var(--accent)",
                    }}>
                      {u.username?.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p style={{ fontWeight: 600, color: "var(--text)", fontSize: 14 }}>{u.username}</p>
                      <p style={{ color: "var(--muted)", fontSize: 12 }}>{u.email}</p>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <Tag color={u.role?.includes("ADMIN") ? "var(--warning)" : "var(--accent)"}>
                      {u.role?.replace("ROLE_", "")}
                    </Tag>
                    <Tag color={u.enabled ? "var(--success)" : "var(--danger)"}>
                      {u.enabled ? "Verified" : "Pending"}
                    </Tag>
                    <Btn
                      variant="danger"
                      onClick={() => deleteUser(u.id, u.username)}
                      disabled={deletingId === u.id || u.username === currentUser?.username}
                      style={{ padding: "6px 14px", fontSize: 12 }}
                    >
                      {deletingId === u.id ? "Deleting..." : "Delete"}
                    </Btn>
                  </div>
                </div>
              ))
            )}
          </Card>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, color = "var(--accent)" }) {
  return (
    <div style={{
      background: "var(--surface)",
      border: "1.5px solid var(--border)",
      borderRadius: 12,
      padding: "20px 24px",
    }}>
      <p style={{ color: "var(--muted)", fontSize: 12, fontWeight: 500, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>{label}</p>
      <p style={{ fontSize: 32, fontWeight: 700, color, fontFamily: "'Syne', sans-serif" }}>{value}</p>
    </div>
  );
}

// ───── Main App ─────
export default function App() {
  const [user, setUser] = useState(loadSession);
  const [page, setPage] = useState(() => (loadSession() ? "profile" : "login"));

  function handleLogin(data) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(data));
    setUser(data);
    setPage("profile");
  }

  async function handleLogout() {
    try {
      await fetch(`${API}/auth/logout`, {
        method: "POST",
        headers: authHeaders(user?.token),
      });
    } catch (error) {
      console.error(error);
    }
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
    setPage("login");
  }

  return (
    <div style={{ background: "var(--bg)", minHeight: "100vh" }}>
      <Navbar user={user} onLogout={handleLogout} setPage={setPage} />
      {!user && page === "login"    && <LoginPage onLogin={handleLogin} switchToRegister={() => setPage("register")} />}
      {!user && page === "register" && <RegisterPage switchToLogin={() => setPage("login")} />}
      {user  && page === "profile"  && <ProfilePage user={user} />}
      {user  && page === "admin"    && <AdminPage currentUser={user} />}
    </div>
  );
}
