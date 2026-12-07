import { Link } from "react-router-dom";
import { resolveImageUrl } from "../services/api";

export default function CategoryTile({ category, count }) {
  const itemCount = count ?? category.product_count ?? 0;
  return (
    <Link
      to={`/search?category=${encodeURIComponent(category.slug)}`}
      className="g-card"
      style={{
        padding: "12px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        transition: "transform 120ms ease-out",
      }}
    >
      <div
        style={{
          height: "76px",
          borderRadius: "12px",
          background:
            category.accent_bg || "var(--color-primary-container)",
          overflow: "hidden",
        }}
      >
        <img
          src={resolveImageUrl(category.image_url)}
          alt={category.name}
          loading="lazy"
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
        <h3
          className="text-title-md"
          style={{ margin: 0, color: "var(--color-on-surface)" }}
        >
          {category.name}
        </h3>
        <span
          className="text-body-sm"
          style={{ color: "var(--color-on-surface-variant)" }}
        >
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </span>
      </div>
    </Link>
  );
}
