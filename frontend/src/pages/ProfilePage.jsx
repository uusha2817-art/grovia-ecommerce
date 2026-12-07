import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronRight,
  Edit3,
  LogOut,
  Package,
  ShoppingBag,
  User,
} from "lucide-react";
import AppShell from "../components/AppShell";
import { useStore } from "../context/StoreContext";
import { extractErrorMessage } from "../services/api";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, updateProfile, logoutCustomer, orders, cartDetails, showToast } =
    useStore();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saving, setSaving] = useState(false);

  const startEdit = () => {
    setFullName(user?.full_name || "");
    setPhone(user?.phone || "");
    setEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (fullName.trim().length < 2 || phone.trim().length < 7) {
      showToast("Enter a valid name and phone number");
      return;
    }
    try {
      setSaving(true);
      await updateProfile({
        full_name: fullName.trim(),
        phone: phone.trim(),
      });
      setEditing(false);
    } catch (err) {
      showToast(extractErrorMessage(err, "Unable to update profile"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell headerTitle="Profile">
      <section
        className="g-card"
        style={{
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "9999px",
                background: "var(--color-primary-container)",
                color: "var(--color-primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <User size={22} />
            </div>

            {user ? (
              <div>
                <h2 className="text-headline-sm" style={{ margin: 0 }}>
                  {user.full_name}
                </h2>
                <p
                  className="text-body-sm"
                  style={{
                    margin: "2px 0 0",
                    color: "var(--color-on-surface-variant)",
                  }}
                >
                  {user.email}
                </p>
                <p
                  className="text-body-sm"
                  style={{
                    margin: "1px 0 0",
                    color: "var(--color-on-surface-variant)",
                  }}
                >
                  {user.phone}
                </p>
              </div>
            ) : (
              <div>
                <h2 className="text-headline-sm" style={{ margin: 0 }}>
                  Guest Shopper
                </h2>
                <p
                  className="text-body-sm"
                  style={{
                    margin: "2px 0 0",
                    color: "var(--color-on-surface-variant)",
                  }}
                >
                  Sign in to place orders and view order history
                </p>
              </div>
            )}
          </div>

          {user ? (
            <button
              type="button"
              className="btn-icon"
              aria-label="Edit profile"
              onClick={startEdit}
            >
              <Edit3 size={17} />
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              style={{ padding: "9px 14px" }}
              onClick={() => navigate("/auth?redirect=/profile")}
            >
              Sign In
            </button>
          )}
        </div>

        {user && editing && (
          <form
            onSubmit={handleSave}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              paddingTop: "10px",
              borderTop: "1px solid var(--color-outline-variant)",
            }}
          >
            <input
              type="text"
              className="g-input"
              placeholder="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <input
              type="tel"
              className="g-input"
              placeholder="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <button
                type="button"
                className="chip"
                style={{ justifyContent: "center", borderRadius: "12px" }}
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="g-card" style={{ overflow: "hidden" }}>
        <Link
          to="/orders"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 16px",
            borderBottom: "1px solid var(--color-outline-variant)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <Package size={20} color="#176B45" />
            <div>
              <p className="text-title-md" style={{ margin: 0 }}>
                My Orders
              </p>
              <p
                className="text-body-sm"
                style={{ margin: 0, color: "var(--color-on-surface-variant)" }}
              >
                {user ? `${orders.length} orders` : "Track past & active orders"}
              </p>
            </div>
          </div>
          <ChevronRight size={18} color="#71796F" />
        </Link>

        <Link
          to="/cart"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <ShoppingBag size={20} color="#176B45" />
            <div>
              <p className="text-title-md" style={{ margin: 0 }}>
                My Cart
              </p>
              <p
                className="text-body-sm"
                style={{ margin: 0, color: "var(--color-on-surface-variant)" }}
              >
                {cartDetails.totalItems}{" "}
                {cartDetails.totalItems === 1 ? "item" : "items"} in basket
              </p>
            </div>
          </div>
          <ChevronRight size={18} color="#71796F" />
        </Link>
      </section>

      {user && (
        <button
          type="button"
          onClick={logoutCustomer}
          className="g-card"
          style={{
            padding: "14px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            color: "var(--color-error)",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          <LogOut size={18} />
          Sign Out
        </button>
      )}
    </AppShell>
  );
}
