import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Mail, Phone, ShoppingBag, User } from "lucide-react";
import AppShell from "../components/AppShell";
import BrandLogo from "../components/BrandLogo";
import { useStore } from "../context/StoreContext";
import { extractErrorMessage } from "../services/api";

export default function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect") || "/";
  const { loginCustomer, registerCustomer, cartDetails } = useStore();

  const [mode, setMode] = useState("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");

    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (mode === "register") {
      if (fullName.trim().length < 2) {
        setError("Please enter your full name.");
        return;
      }
      if (phone.trim().length < 7) {
        setError("Please enter a valid phone number.");
        return;
      }
    }

    try {
      setSubmitting(true);
      if (mode === "register") {
        await registerCustomer({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
        });
      } else {
        await loginCustomer({
          email: email.trim().toLowerCase(),
          password,
        });
      }
      navigate(redirect, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Authentication failed."));
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      headerTitle={mode === "signin" ? "Sign In" : "Create Account"}
      showBack
      showBottomNav={false}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            paddingTop: "4px",
          }}
        >
          <BrandLogo />
          <h2 className="text-headline-lg" style={{ margin: 0 }}>
            {mode === "signin"
              ? "Welcome back to Grovia"
              : "Create your Grovia account"}
          </h2>
          <p
            className="text-body-md"
            style={{ margin: 0, color: "var(--color-on-surface-variant)" }}
          >
            {mode === "signin"
              ? "Sign in to place orders and track your groceries."
              : "Quick setup — just your name, phone, and email."}
          </p>
        </div>

        {cartDetails.totalItems > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "12px 14px",
              borderRadius: "12px",
              background: "var(--color-primary-container)",
              color: "var(--color-on-primary-container)",
            }}
            className="text-label-md"
          >
            <ShoppingBag size={18} />
            Your {cartDetails.totalItems} cart{" "}
            {cartDetails.totalItems === 1 ? "item is" : "items are"} saved and
            will stay ready for checkout.
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "6px",
            padding: "4px",
            borderRadius: "14px",
            background: "var(--color-surface-container)",
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError("");
            }}
            className="text-label-lg"
            style={{
              border: "none",
              borderRadius: "10px",
              padding: "10px",
              cursor: "pointer",
              background: mode === "signin" ? "#ffffff" : "transparent",
              color:
                mode === "signin"
                  ? "var(--color-on-surface)"
                  : "var(--color-on-surface-variant)",
              boxShadow: mode === "signin" ? "var(--shadow-card)" : "none",
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className="text-label-lg"
            style={{
              border: "none",
              borderRadius: "10px",
              padding: "10px",
              cursor: "pointer",
              background: mode === "register" ? "#ffffff" : "transparent",
              color:
                mode === "register"
                  ? "var(--color-on-surface)"
                  : "var(--color-on-surface-variant)",
              boxShadow: mode === "register" ? "var(--shadow-card)" : "none",
            }}
          >
            Create Account
          </button>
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
          {mode === "register" && (
            <label className="g-field">
              <span className="text-label-md">Full name</span>
              <div className="g-input-wrap">
                <span className="g-input-icon">
                  <User size={18} />
                </span>
                <input
                  type="text"
                  className="g-input with-icon"
                  placeholder="e.g. Maya Patel"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            </label>
          )}

          <label className="g-field">
            <span className="text-label-md">Email address</span>
            <div className="g-input-wrap">
              <span className="g-input-icon">
                <Mail size={18} />
              </span>
              <input
                type="email"
                inputMode="email"
                className="g-input with-icon"
                placeholder="maya@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </label>

          {mode === "register" && (
            <label className="g-field">
              <span className="text-label-md">Phone number</span>
              <div className="g-input-wrap">
                <span className="g-input-icon">
                  <Phone size={18} />
                </span>
                <input
                  type="tel"
                  inputMode="tel"
                  className="g-input with-icon"
                  placeholder="+1 415 890 2314"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </label>
          )}

          <label className="g-field">
            <span className="text-label-md">Password</span>
            <div className="g-input-wrap">
              <span className="g-input-icon">
                <Lock size={18} />
              </span>
              <input
                type="password"
                className="g-input with-icon"
                placeholder="Minimum 6 characters"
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
            {submitting
              ? "Please wait..."
              : mode === "signin"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
