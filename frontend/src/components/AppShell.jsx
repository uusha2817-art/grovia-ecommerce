import { NavLink, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Home,
  LayoutGrid,
  Package,
  Search,
  ShoppingBag,
  User,
} from "lucide-react";
import { useStore } from "../context/StoreContext";
import Toast from "./Toast";

export default function AppShell({
  children,
  showBottomNav = true,
  headerTitle,
  showBack = false,
  onBack,
  headerRight,
  customHeader,
}) {
  const navigate = useNavigate();
  const { cartDetails, toastMessage } = useStore();
  const count = cartDetails.totalItems;

  const handleBack = () => {
    if (onBack) onBack();
    else navigate(-1);
  };

  return (
    <div className="grovia-viewport">
      <div className="grovia-shell">
        {customHeader ? (
          customHeader
        ) : headerTitle ? (
          <header
            className="grovia-header"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {showBack && (
                <button
                  type="button"
                  className="btn-icon"
                  aria-label="Back"
                  onClick={handleBack}
                >
                  <ArrowLeft size={19} />
                </button>
              )}
              <h1
                className="text-headline-md"
                style={{ margin: 0, color: "var(--color-on-surface)" }}
              >
                {headerTitle}
              </h1>
            </div>
            {headerRight || null}
          </header>
        ) : null}

        <main className={showBottomNav ? "grovia-page" : "grovia-page-no-nav"}>
          {children}
        </main>

        {showBottomNav && (
          <nav className="grovia-bottom-nav" aria-label="Primary navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `bottom-nav-item ${isActive ? "active" : ""}`
              }
            >
              <span className="nav-pill">
                <Home size={20} />
              </span>
              <span className="text-label-sm">Home</span>
            </NavLink>

            <NavLink
              to="/categories"
              className={({ isActive }) =>
                `bottom-nav-item ${isActive ? "active" : ""}`
              }
            >
              <span className="nav-pill">
                <LayoutGrid size={20} />
              </span>
              <span className="text-label-sm">Categories</span>
            </NavLink>

            <NavLink
              to="/search"
              className={({ isActive }) =>
                `bottom-nav-item ${isActive ? "active" : ""}`
              }
            >
              <span className="nav-pill">
                <Search size={20} />
              </span>
              <span className="text-label-sm">Search</span>
            </NavLink>

            <NavLink
              to="/cart"
              className={({ isActive }) =>
                `bottom-nav-item ${isActive ? "active" : ""}`
              }
            >
              <span className="nav-pill">
                <ShoppingBag size={19} />
                {count > 0 && (
                  <span className="nav-badge tabular-nums">{count}</span>
                )}
              </span>
              <span className="text-label-sm">Cart</span>
            </NavLink>

            <NavLink
              to="/orders"
              className={({ isActive }) =>
                `bottom-nav-item ${isActive ? "active" : ""}`
              }
            >
              <span className="nav-pill">
                <Package size={19} />
              </span>
              <span className="text-label-sm">Orders</span>
            </NavLink>

            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `bottom-nav-item ${isActive ? "active" : ""}`
              }
            >
              <span className="nav-pill">
                <User size={19} />
              </span>
              <span className="text-label-sm">Profile</span>
            </NavLink>
          </nav>
        )}

        <Toast message={toastMessage} />
      </div>
    </div>
  );
}
