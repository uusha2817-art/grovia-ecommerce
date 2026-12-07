import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, ChevronRight, Package, X } from "lucide-react";
import AppShell from "../components/AppShell";
import EmptyState from "../components/EmptyState";
import { StatusBadge } from "../components/StatusBadge";
import { useStore } from "../context/StoreContext";
import {
  extractErrorMessage,
  formatMoney,
  resolveImageUrl,
} from "../services/api";

function formatOrderDate(iso) {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const placedNumber = searchParams.get("placed");
  const {
    user,
    orders,
    ordersLoading,
    refreshOrders,
    cancelOrder,
    showToast,
  } = useStore();
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (user) refreshOrders();
  }, [user, refreshOrders]);

  if (!user) {
    return (
      <AppShell headerTitle="My Orders" showBack>
        <EmptyState
          icon={Package}
          title="Sign in to view your orders"
          description="Keep track of active deliveries and past grocery orders once you sign in."
          actionLabel="Sign In"
          onAction={() => navigate("/auth?redirect=/orders")}
        />
      </AppShell>
    );
  }

  const handleCancel = async (orderId) => {
    if (cancelling) return;
    try {
      setCancelling(true);
      const updated = await cancelOrder(orderId);
      setSelectedOrder(updated);
    } catch (err) {
      showToast(extractErrorMessage(err, "Unable to cancel order."));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <AppShell headerTitle="My Orders" showBack>
      {placedNumber && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "12px 14px",
            borderRadius: "14px",
            background: "var(--color-primary-container)",
            color: "var(--color-on-primary-container)",
          }}
        >
          <CheckCircle2 size={20} />
          <div>
            <p className="text-label-lg" style={{ margin: 0 }}>
              Order {placedNumber} confirmed!
            </p>
            <p className="text-body-sm" style={{ margin: "2px 0 0" }}>
              Your groceries are being prepared for quick dispatch.
            </p>
          </div>
        </div>
      )}

      {ordersLoading && orders.length === 0 ? (
        <div className="g-card" style={{ padding: "24px", textAlign: "center" }}>
          <span className="text-body-md">Loading your orders...</span>
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          description="When you place your first grocery order, you can track its status here."
          actionLabel="Start shopping"
          onAction={() => navigate("/")}
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {orders.map((order) => (
            <article
              key={order.id}
              className="g-card"
              style={{
                padding: "14px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                }}
              >
                <div>
                  <span
                    className="text-mono-sm"
                    style={{ color: "var(--color-on-surface)" }}
                  >
                    {order.order_number}
                  </span>
                  <p
                    className="text-body-sm"
                    style={{
                      margin: "2px 0 0",
                      color: "var(--color-on-surface-variant)",
                    }}
                  >
                    {formatOrderDate(order.created_at)}
                  </p>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div style={{ display: "flex", gap: "8px", overflowX: "auto" }}>
                {order.items.slice(0, 4).map((item, idx) => (
                  <img
                    key={idx}
                    src={resolveImageUrl(item.product_image)}
                    alt={item.product_name}
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "10px",
                      objectFit: "cover",
                      border: "1px solid var(--color-outline-variant)",
                    }}
                  />
                ))}
              </div>

              <div
                style={{
                  borderTop: "1px solid var(--color-outline-variant)",
                  paddingTop: "10px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div className="tabular-nums">
                  <span
                    className="text-body-sm"
                    style={{ color: "var(--color-on-surface-variant)" }}
                  >
                    {order.items.reduce((sum, i) => sum + i.quantity, 0)} items •{" "}
                  </span>
                  <span className="text-label-lg">
                    {formatMoney(order.total_amount)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOrder(order)}
                  className="chip"
                  style={{ padding: "6px 11px" }}
                >
                  View details <ChevronRight size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedOrder && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedOrder(null)}
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "12px",
              }}
            >
              <div>
                <h2 className="text-headline-md" style={{ margin: 0 }}>
                  Order {selectedOrder.order_number}
                </h2>
                <p
                  className="text-body-sm"
                  style={{
                    margin: "2px 0 0",
                    color: "var(--color-on-surface-variant)",
                  }}
                >
                  {formatOrderDate(selectedOrder.created_at)}
                </p>
              </div>
              <button
                type="button"
                className="btn-icon"
                aria-label="Close order details"
                onClick={() => setSelectedOrder(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 12px",
                  borderRadius: "12px",
                  background: "var(--color-surface-container-low)",
                }}
              >
                <div>
                  <p className="text-title-md" style={{ margin: 0 }}>
                    {selectedOrder.customer_name}
                  </p>
                  <p
                    className="text-body-sm"
                    style={{
                      margin: 0,
                      color: "var(--color-on-surface-variant)",
                    }}
                  >
                    {selectedOrder.customer_phone}
                  </p>
                </div>
                <StatusBadge status={selectedOrder.status} />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {selectedOrder.items.map((item, i) => (
                  <div
                    key={i}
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
                      }}
                    >
                      <img
                        src={resolveImageUrl(item.product_image)}
                        alt={item.product_name}
                        style={{
                          width: "42px",
                          height: "42px",
                          borderRadius: "10px",
                          objectFit: "cover",
                        }}
                      />
                      <div>
                        <p className="text-title-md" style={{ margin: 0 }}>
                          {item.product_name}
                        </p>
                        <p
                          className="text-body-sm tabular-nums"
                          style={{
                            margin: 0,
                            color: "var(--color-on-surface-variant)",
                          }}
                        >
                          {item.quantity} × {formatMoney(item.unit_price)} (
                          {item.unit})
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
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
                className="tabular-nums"
              >
                <span className="text-headline-sm">Total Paid</span>
                <span className="text-headline-md">
                  {formatMoney(selectedOrder.total_amount)}
                </span>
              </div>

              {(selectedOrder.status === "Pending" ||
                selectedOrder.status === "Confirmed") && (
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={() => handleCancel(selectedOrder.id)}
                  style={{
                    width: "100%",
                    borderRadius: "12px",
                    border: "1px solid var(--color-error)",
                    background: "var(--color-error-container)",
                    color: "var(--color-on-error-container)",
                    padding: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                  className="text-label-lg"
                >
                  {cancelling ? "Cancelling..." : "Cancel Order"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
