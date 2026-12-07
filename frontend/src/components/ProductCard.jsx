import { Link } from "react-router-dom";
import { Minus, Plus } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { formatMoney, resolveImageUrl } from "../services/api";

export default function ProductCard({ product, compactWidth = false }) {
  const { getCartQuantity, addToCart, updateCartQuantity } = useStore();
  const qty = getCartQuantity(product.id);
  const outOfStock = product.stock_quantity <= 0;

  return (
    <article
      className="g-card"
      style={{
        width: compactWidth ? "156px" : "100%",
        flexShrink: compactWidth ? 0 : undefined,
        padding: "10px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: "8px",
        opacity: outOfStock ? 0.82 : 1,
      }}
    >
      <Link
        to={`/product/${product.id}`}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          flex: 1,
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: compactWidth ? "112px" : "122px",
            borderRadius: "12px",
            background: "var(--color-surface-container-low)",
            overflow: "hidden",
          }}
        >
          <img
            src={resolveImageUrl(product.image_url)}
            alt={product.name}
            loading="lazy"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
          {product.discount_percent > 0 && (
            <span
              className="badge-discount tabular-nums"
              style={{
                position: "absolute",
                top: "7px",
                left: "7px",
              }}
            >
              {product.discount_percent}% OFF
            </span>
          )}
          {outOfStock && (
            <span
              className="badge-status badge-error"
              style={{
                position: "absolute",
                bottom: "7px",
                left: "7px",
              }}
            >
              Out of Stock
            </span>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          <h3
            className="text-title-md"
            style={{
              margin: 0,
              color: "var(--color-on-surface)",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              minHeight: "38px",
            }}
          >
            {product.name}
          </h3>
          <span
            className="text-body-sm"
            style={{ color: "var(--color-on-surface-variant)" }}
          >
            {product.unit}
          </span>
        </div>
      </Link>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          marginTop: "auto",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "6px",
          }}
          className="tabular-nums"
        >
          <span
            className="text-label-lg"
            style={{ color: "var(--color-on-surface)" }}
          >
            {formatMoney(product.selling_price)}
          </span>
          {product.mrp > product.selling_price && (
            <span
              className="text-body-sm"
              style={{
                color: "var(--color-outline)",
                textDecoration: "line-through",
              }}
            >
              {formatMoney(product.mrp)}
            </span>
          )}
        </div>

        {qty > 0 ? (
          <div className="stepper-box">
            <button
              type="button"
              className="stepper-btn"
              aria-label={`Decrease ${product.name}`}
              onClick={() => updateCartQuantity(product.id, qty - 1)}
            >
              <Minus size={15} />
            </button>
            <span className="text-label-md tabular-nums">{qty}</span>
            <button
              type="button"
              className="stepper-btn"
              aria-label={`Increase ${product.name}`}
              onClick={() => updateCartQuantity(product.id, qty + 1)}
            >
              <Plus size={15} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn-add"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1)}
          >
            {outOfStock ? "Out of stock" : "ADD"}
          </button>
        )}
      </div>
    </article>
  );
}
