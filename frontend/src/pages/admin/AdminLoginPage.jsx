import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Mail, Shield } from "lucide-react";
import AppShell from "../../components/AppShell";
import { useStore } from "../../context/StoreContext";
import { extractErrorMessage } from "../../services/api";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { loginAdmin } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid admin email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    try {
      setSubmitting(true);
      await loginAdmin(email.trim().toLowerCase(), password);
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Invalid admin credentials."));
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      headerTitle="Admin Sign In"
      showBack
      onBack={() => navigate("/")}
      showBottomNav={false}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "18px",
          paddingTop: "8px",
        }}
      >
        <div
          className="g-card"
          style={{
            padding: "16px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            background: "var(--color-primary-container)",
            color: "var(--color-on-primary-container)",
          }}
        >
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "12px",
              background: "var(--color-primary)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Shield size={20} />
          </div>
          <div>
            <h2 className="text-headline-sm" style={{ margin: 0 }}>
              Grovia Store Admin
            </h2>
            <p className="text-body-sm" style={{ margin: "2px 0 0" }}>
              Protected inventory, catalog &amp; order console
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="g-card"
          style={{
            padding: "16px",
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          <label className="g-field">
            <span className="text-label-md">Admin email</span>
            <div className="g-input-wrap">
              <span className="g-input-icon">
                <Mail size={18} />
              </span>
              <input
                type="email"
                inputMode="email"
                className="g-input with-icon"
                placeholder="admin@grovia.app"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </label>

          <label className="g-field">
            <span className="text-label-md">Password</span>
            <div className="g-input-wrap">
              <span className="g-input-icon">
                <Lock size={18} />
              </span>
              <input
                type="password"
                className="g-input with-icon"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </label>

          {error && (
            <div
              role="alert"
              style={{
                padding: "10px 12px",
                borderRadius: "10px",
                background: "var(--color-error-container)",
                color: "var(--color-on-error-container)",
              }}
              className="text-body-md"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary"
            style={{ width: "100%" }}
          >
            {submitting ? "Signing In..." : "Sign In to Admin Panel"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
