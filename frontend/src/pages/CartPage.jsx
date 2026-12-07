import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import AppShell from "../components/AppShell";
import EmptyState from "../components/EmptyState";
import { useStore } from "../context/StoreContext";
import { formatMoney, resolveImageUrl } from "../services/api";

export default function CartPage() {
  const navigate = useNavigate();
  const {
    cartDetails,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    user,
  } = useStore();

  const handleCheckout = () => {
    if (!user) {
      navigate("/auth?redirect=/checkout");
    } else {
      navigate("/checkout");
    }
  };

  return (
    <AppShell
      headerTitle="My Cart"
      headerRight={
        cartDetails.items.length > 0 ? (
          <button
            type="button"
            onClick={clearCart}
            className="text-label-md"
            style={{
              border: "none",
              background: "transparent",
              color: "var(--color-error)",
              cursor: "pointer",
            }}
          >
            Clear all
          </button>
        ) : null
      }
    >
      {cartDetails.items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Add fresh fruits, dairy, bakery loaves, and daily essentials to get started."
          actionLabel="Browse fresh produce"
          onAction={() => navigate("/")}
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px", paddingBottom: "76px" }}>
          {cartDetails.totalDiscount > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 14px",
                borderRadius: "12px",
                background: "var(--color-secondary-container)",
                color: "var(--color-on-secondary-container)",
              }}
              className="text-label-md tabular-nums"
            >
              <Sparkles size={16} color="#176B45" />
              You are saving {formatMoney(cartDetails.totalDiscount)} on this order
            </div>
          )}

          {/* Cart Items */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {cartDetails.items.map((item) => (
              <article
                key={item.id}
                className="g-card"
                style={{
                  padding: "12px",
                  display: "flex",
                  gap: "12px",
                  alignItems: "center",
                }}
              >
                <Link
                  to={`/product/${item.id}`}
                  style={{
                    width: "68px",
                    height: "68px",
                    borderRadius: "12px",
                    overflow: "hidden",
                    background: "var(--color-surface-container-low)",
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={resolveImageUrl(item.image_url)}
                    alt={item.name}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </Link>

                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "4px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                    <Link to={`/product/${item.id}`} style={{ minWidth: 0 }}>
                      <h3
                        className="text-title-md"
                        style={{
                          margin: 0,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {item.name}
                      </h3>
                    </Link>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeFromCart(item.id)}
                      style={{
                        border: "none",
                        background: "transparent",
                        color: "var(--color-outline)",
                        cursor: "pointer",
                        padding: "2px",
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <span
                    className="text-body-sm"
                    style={{ color: "var(--color-on-surface-variant)" }}
                  >
                    {item.unit}
                  </span>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginTop: "4px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }} className="tabular-nums">
                      <span className="text-label-lg">
                        {formatMoney(item.line_total)}
                      </span>
                      {item.line_mrp > item.line_total && (
                        <span
                          className="text-body-sm"
                          style={{
                            color: "var(--color-outline)",
                            textDecoration: "line-through",
                          }}
                        >
                          {formatMoney(item.line_mrp)}
                        </span>
                      )}
                    </div>

                    <div className="stepper-box" style={{ width: "92px", height: "30px" }}>
                      <button
                        type="button"
                        className="stepper-btn"
                        aria-label={`Decrease ${item.name}`}
                        onClick={() =>
                          updateCartQuantity(item.id, item.quantity - 1)
                        }
                        style={{ width: "26px", height: "24px" }}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="text-label-md tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        className="stepper-btn"
                        aria-label={`Increase ${item.name}`}
                        onClick={() =>
                          updateCartQuantity(item.id, item.quantity + 1)
                        }
                        style={{ width: "26px", height: "24px" }}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Bill Summary */}
          <section
            className="g-card"
            style={{
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <h2 className="text-headline-sm" style={{ margin: 0 }}>
              Order Summary
            </h2>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                color: "var(--color-on-surface-variant)",
              }}
              className="text-body-md tabular-nums"
            >
              <span>Items total ({cartDetails.totalItems})</span>
              <span>{formatMoney(cartDetails.subtotalMrp)}</span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                color: "var(--color-primary)",
              }}
              className="text-body-md tabular-nums"
            >
              <span>Product discount</span>
              <span>-{formatMoney(cartDetails.totalDiscount)}</span>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                color: "var(--color-on-surface-variant)",
              }}
              className="text-body-md"
            >
              <span>Express delivery</span>
              <span style={{ color: "var(--color-primary)", fontWeight: 700 }}>
                FREE
              </span>
            </div>

            <div
              style={{
                borderTop: "1px solid var(--color-outline-variant)",
                paddingTop: "10px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
              className="tabular-nums"
            >
              <span className="text-headline-sm">Total Amount</span>
              <span className="text-headline-md">
                {formatMoney(cartDetails.totalAmount)}
              </span>
            </div>
          </section>

          {/* Sticky Continue to Order CTA */}
          <div
            style={{
              position: "fixed",
              bottom: "80px",
              left: "50%",
              transform: "translateX(-50%)",
              width: "calc(100% - 32px)",
              maxWidth: "398px",
              zIndex: 35,
            }}
          >
            <button
              type="button"
              className="btn-primary"
              onClick={handleCheckout}
              style={{
                width: "100%",
                justifyContent: "space-between",
                padding: "14px 18px",
                boxShadow: "0 8px 20px rgba(23, 107, 69, 0.28)",
              }}
            >
              <span className="tabular-nums">
                {formatMoney(cartDetails.totalAmount)} •{" "}
                {cartDetails.totalItems}{" "}
                {cartDetails.totalItems === 1 ? "item" : "items"}
              </span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                Continue to order <ArrowRight size={17} />
              </span>
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
