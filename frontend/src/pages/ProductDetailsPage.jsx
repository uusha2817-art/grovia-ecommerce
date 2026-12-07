import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  CheckCircle2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import AppShell from "../components/AppShell";
import EmptyState from "../components/EmptyState";
import ProductCard from "../components/ProductCard";
import { StockBadge } from "../components/StatusBadge";
import { useStore } from "../context/StoreContext";
import {
  formatMoney,
  productsApi,
  resolveImageUrl,
} from "../services/api";

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { cartDetails, addToCart, getCartQuantity } = useStore();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setQty(1);
    productsApi
      .getById(id)
      .then((item) => {
        if (!active) return;
        setProduct(item);
        return productsApi.list({ category_slug: item.category_slug });
      })
      .then((rel) => {
        if (!active || !rel) return;
        setRelated(rel.filter((p) => String(p.id) !== String(id)).slice(0, 4));
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <AppShell headerTitle="Product Details" showBack showBottomNav={false}>
        <div className="g-card" style={{ padding: "24px", textAlign: "center" }}>
          <span className="text-body-md">Loading product...</span>
        </div>
      </AppShell>
    );
  }

  if (!product) {
    return (
      <AppShell headerTitle="Product Details" showBack showBottomNav={false}>
        <EmptyState
          icon={ShoppingBag}
          title="Product not found"
          description="This item may have been removed or is no longer available."
          actionLabel="Browse fresh produce"
          onAction={() => navigate("/")}
        />
      </AppShell>
    );
  }

  const outOfStock = product.stock_quantity <= 0;
  const inCartQty = getCartQuantity(product.id);
  const maxAddable = Math.max(0, product.stock_quantity - inCartQty);
  const savings = Math.max(0, product.mrp - product.selling_price);

  const handleAdd = async () => {
    if (outOfStock) return;
    await addToCart(product, qty);
    setQty(1);
  };

  return (
    <AppShell
      headerTitle="Product Details"
      showBack
      showBottomNav={false}
      headerRight={
        <Link
          to="/cart"
          className="btn-icon"
          aria-label="Open cart"
          style={{ position: "relative" }}
        >
          <ShoppingBag size={18} />
          {cartDetails.totalItems > 0 && (
            <span
              className="nav-badge tabular-nums"
              style={{ top: "-4px", right: "-4px" }}
            >
              {cartDetails.totalItems}
            </span>
          )}
        </Link>
      }
    >
      <div
        style={{
          paddingBottom: "84px",
          display: "flex",
          flexDirection: "column",
          gap: "18px",
        }}
      >
        <div
          className="g-card"
          style={{
            position: "relative",
            borderRadius: "20px",
            overflow: "hidden",
            height: "260px",
            background: "var(--color-surface-container-low)",
          }}
        >
          <img
            src={resolveImageUrl(product.image_url)}
            alt={product.name}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
          {product.discount_percent > 0 && (
            <span
              className="badge-discount tabular-nums"
              style={{
                position: "absolute",
                top: "14px",
                left: "14px",
                padding: "4px 10px",
                fontSize: "12px",
              }}
            >
              {product.discount_percent}% OFF
            </span>
          )}
        </div>

        <section
          className="g-card"
          style={{
            padding: "16px",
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
            <Link
              to={`/search?category=${encodeURIComponent(product.category_slug)}`}
              className="badge-status badge-neutral"
            >
              {product.category_name}
            </Link>
            <StockBadge stock={product.stock_quantity} />
          </div>

          <div>
            <h1 className="text-headline-lg" style={{ margin: 0 }}>
              {product.name}
            </h1>
            <p
              className="text-body-md"
              style={{
                margin: "4px 0 0",
                color: "var(--color-on-surface-variant)",
              }}
            >
              {product.unit} • SKU{" "}
              <span className="text-mono-sm">{product.sku}</span>
            </p>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "10px",
              paddingTop: "4px",
            }}
            className="tabular-nums"
          >
            <span className="text-headline-lg">
              {formatMoney(product.selling_price)}
            </span>
            {product.mrp > product.selling_price && (
              <span
                className="text-body-lg"
                style={{
                  color: "var(--color-outline)",
                  textDecoration: "line-through",
                }}
              >
                {formatMoney(product.mrp)}
              </span>
            )}
            {savings > 0 && (
              <span
                className="text-label-md"
                style={{ color: "var(--color-primary)" }}
              >
                Save {formatMoney(savings)}
              </span>
            )}
          </div>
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
          <h2 className="text-headline-sm" style={{ margin: 0 }}>
            About this product
          </h2>
          <p
            className="text-body-lg"
            style={{ margin: 0, color: "var(--color-on-surface-variant)" }}
          >
            {product.description}
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
              paddingTop: "6px",
            }}
          >
            <div
              style={{
                padding: "10px 12px",
                borderRadius: "12px",
                background: "var(--color-surface-container-low)",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Truck size={18} color="#176B45" />
              <span className="text-body-sm">10-min express dispatch</span>
            </div>
            <div
              style={{
                padding: "10px 12px",
                borderRadius: "12px",
                background: "var(--color-surface-container-low)",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <ShieldCheck size={18} color="#176B45" />
              <span className="text-body-sm">Freshness checked</span>
            </div>
          </div>

          {inCartQty > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 12px",
                borderRadius: "12px",
                background: "var(--color-primary-container)",
                color: "var(--color-on-primary-container)",
              }}
            >
              <span
                className="text-label-md"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
              >
                <CheckCircle2 size={16} /> {inCartQty} currently in your cart
              </span>
              <Link
                to="/cart"
                className="text-label-md"
                style={{ textDecoration: "underline" }}
              >
                Go to cart
              </Link>
            </div>
          )}
        </section>

        {related.length > 0 && (
          <section style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <h2 className="text-headline-sm" style={{ margin: 0 }}>
              More in {product.category_name}
            </h2>
            <div className="horizontal-scroll">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} compactWidth />
              ))}
            </div>
          </section>
        )}
      </div>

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
          boxShadow: "var(--shadow-sticky)",
          padding: "12px 16px calc(12px + env(safe-area-inset-bottom, 0px))",
          display: "flex",
          alignItems: "center",
          gap: "12px",
          zIndex: 45,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            border: "1px solid var(--color-outline-variant)",
            borderRadius: "12px",
            height: "46px",
            padding: "0 4px",
            background: "var(--color-surface-container-low)",
          }}
        >
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={outOfStock || qty <= 1}
            style={{
              width: "34px",
              height: "36px",
              border: "none",
              background: "transparent",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <Minus size={16} />
          </button>
          <span
            className="text-label-lg tabular-nums"
            style={{ minWidth: "28px", textAlign: "center" }}
          >
            {qty}
          </span>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() =>
              setQty((q) => Math.min(Math.max(1, maxAddable), q + 1))
            }
            disabled={outOfStock || qty >= maxAddable}
            style={{
              width: "34px",
              height: "36px",
              border: "none",
              background: "transparent",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <Plus size={16} />
          </button>
        </div>

        <button
          type="button"
          className="btn-primary"
          disabled={outOfStock || maxAddable <= 0}
          onClick={handleAdd}
          style={{ flex: 1, height: "46px" }}
        >
          <ShoppingBag size={18} />
          {outOfStock
            ? "Out of stock"
            : maxAddable <= 0
              ? "Max stock in cart"
              : `Add to cart • ${formatMoney(product.selling_price * qty)}`}
        </button>
      </div>
    </AppShell>
  );
}
