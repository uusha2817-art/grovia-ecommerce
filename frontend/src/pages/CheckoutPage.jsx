import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Phone, ShoppingBag, User } from "lucide-react";
import AppShell from "../components/AppShell";
import EmptyState from "../components/EmptyState";
import { useStore } from "../context/StoreContext";
import {
  extractErrorMessage,
  formatMoney,
  resolveImageUrl,
} from "../services/api";

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user, customerToken, cartDetails, placeOrder } = useStore();

  const [customerName, setCustomerName] = useState(user?.full_name || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKey = useMemo(
    () =>
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `ord-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    []
  );

  useEffect(() => {
    if (!customerToken) {
      navigate("/auth?redirect=/checkout", { replace: true });
    }
  }, [customerToken, navigate]);

  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.full_name || "");
      if (!customerPhone) setCustomerPhone(user.phone || "");
    }
  }, [user, customerName, customerPhone]);

  if (!customerToken || !user) return null;

  if (cartDetails.items.length === 0) {
    return (
      <AppShell headerTitle="Checkout" showBack showBottomNav={false}>
        <EmptyState
          icon={ShoppingBag}
          title="No items to checkout"
          description="Your cart is empty. Add groceries first to place an order."
          actionLabel="Browse groceries"
          onAction={() => navigate("/")}
        />
      </AppShell>
    );
  }

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");

    if (customerName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (customerPhone.trim().length < 7) {
      setError("Please enter a valid phone number.");
      return;
    }

    try {
      setSubmitting(true);
      const order = await placeOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        idempotencyKey,
      });
      navigate(`/orders?placed=${encodeURIComponent(order.order_number)}`, {
        replace: true,
      });
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to place order."));
      setSubmitting(false);
    }
  };

  return (
    <AppShell headerTitle="Checkout" showBack showBottomNav={false}>
      <form
        onSubmit={handleConfirm}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          paddingBottom: "84px",
        }}
      >
        <section
          className="g-card"
          style={{
            padding: "16px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <h2 className="text-headline-sm" style={{ margin: 0 }}>
            Customer Details
          </h2>

          <label className="g-field">
            <span className="text-label-md">Customer name</span>
            <div className="g-input-wrap">
              <span className="g-input-icon">
                <User size={18} />
              </span>
              <input
                type="text"
                className="g-input with-icon"
                placeholder="Your full name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
          </label>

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
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
          </label>
        </section>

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
            }}
          >
            <h2 className="text-headline-sm" style={{ margin: 0 }}>
              Order Summary
            </h2>
            <span className="badge-status badge-success">
              {cartDetails.totalItems}{" "}
              {cartDetails.totalItems === 1 ? "item" : "items"}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {cartDetails.items.map((item) => (
              <div
                key={item.product_id || item.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    minWidth: 0,
                  }}
                >
                  <img
                    src={resolveImageUrl(item.image_url)}
                    alt={item.name}
                    style={{
                      width: "42px",
                      height: "42px",
                      borderRadius: "10px",
                      objectFit: "cover",
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <p
                      className="text-title-md"
                      style={{
                        margin: 0,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {item.name}
                    </p>
                    <p
                      className="text-body-sm tabular-nums"
                      style={{
                        margin: 0,
                        color: "var(--color-on-surface-variant)",
                      }}
                    >
                      {item.quantity} × {formatMoney(item.selling_price)}
                    </p>
                  </div>
                </div>
                <span className="text-label-lg tabular-nums">
                  {formatMoney(item.line_total)}
                </span>
              </div>
            ))}
          </div>

          <div
            style={{
              borderTop: "1px solid var(--color-outline-variant)",
              paddingTop: "10px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            }}
            className="tabular-nums"
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                color: "var(--color-on-surface-variant)",
              }}
              className="text-body-md"
            >
              <span>Subtotal (MRP)</span>
              <span>{formatMoney(cartDetails.subtotalMrp)}</span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                color: "var(--color-primary)",
              }}
              className="text-body-md"
            >
              <span>Savings</span>
              <span>-{formatMoney(cartDetails.totalDiscount)}</span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                paddingTop: "4px",
              }}
            >
              <span className="text-headline-sm">Total Amount</span>
              <span className="text-headline-md">
                {formatMoney(cartDetails.totalAmount)}
              </span>
            </div>
          </div>
        </section>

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

        <div
          style={{
            position: "fixed",
            bottom: 0,
            left: "50%",
            transform: "translateX(-50%)",
            width: "100%",
            maxWidth: "430px",
            background: "#ffffff",
            borderTop: "1px solid var(--color-outline-variant)",
            padding: "12px 16px calc(12px + env(safe-area-inset-bottom, 0px))",
            zIndex: 45,
          }}
        >
          <button
            type="submit"
            className="btn-primary"
            disabled={submitting}
            style={{ width: "100%", height: "48px" }}
          >
            <CheckCircle2 size={18} />
            {submitting
              ? "Confirming..."
              : `Confirm Order • ${formatMoney(cartDetails.totalAmount)}`}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
