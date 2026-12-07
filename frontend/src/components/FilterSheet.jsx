import { X } from "lucide-react";

const SORT_OPTIONS = [
  { id: "popularity", label: "Popularity" },
  { id: "price_asc", label: "Price: Low to High" },
  { id: "price_desc", label: "Price: High to Low" },
  { id: "newest", label: "Newest First" },
];

const DISCOUNT_OPTIONS = [
  { value: 0, label: "All discounts" },
  { value: 15, label: "15%+ Off" },
  { value: 20, label: "20%+ Off" },
  { value: 25, label: "25%+ Off" },
];

export default function FilterSheet({
  open,
  onClose,
  categories,
  filters,
  onChangeFilters,
  onReset,
}) {
  if (!open) return null;

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Filter and sort products"
      onClick={onClose}
    >
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "16px",
          }}
        >
          <h2 className="text-headline-md" style={{ margin: 0 }}>
            Filter &amp; Sort
          </h2>
          <button
            type="button"
            className="btn-icon"
            aria-label="Close filters"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div>
            <p
              className="text-label-md"
              style={{ margin: "0 0 8px", color: "var(--color-on-surface)" }}
            >
              Sort by
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`chip ${filters.sort === opt.id ? "active" : ""}`}
                  onClick={() =>
                    onChangeFilters({ ...filters, sort: opt.id })
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p
              className="text-label-md"
              style={{ margin: "0 0 8px", color: "var(--color-on-surface)" }}
            >
              Category
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              <button
                type="button"
                className={`chip ${filters.categorySlug === "" ? "active" : ""}`}
                onClick={() =>
                  onChangeFilters({ ...filters, categorySlug: "" })
                }
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`chip ${
                    filters.categorySlug === cat.slug ? "active" : ""
                  }`}
                  onClick={() =>
                    onChangeFilters({ ...filters, categorySlug: cat.slug })
                  }
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p
              className="text-label-md"
              style={{ margin: "0 0 8px", color: "var(--color-on-surface)" }}
            >
              Price range ($)
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <input
                type="number"
                min="0"
                step="0.5"
                placeholder="Min $"
                className="g-input"
                value={filters.minPrice}
                onChange={(e) =>
                  onChangeFilters({ ...filters, minPrice: e.target.value })
                }
              />
              <input
                type="number"
                min="0"
                step="0.5"
                placeholder="Max $"
                className="g-input"
                value={filters.maxPrice}
                onChange={(e) =>
                  onChangeFilters({ ...filters, maxPrice: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <p
              className="text-label-md"
              style={{ margin: "0 0 8px", color: "var(--color-on-surface)" }}
            >
              Minimum discount
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {DISCOUNT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`chip ${
                    filters.minDiscount === opt.value ? "active" : ""
                  }`}
                  onClick={() =>
                    onChangeFilters({ ...filters, minDiscount: opt.value })
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 14px",
              borderRadius: "12px",
              background: "var(--color-surface-container-low)",
              cursor: "pointer",
            }}
          >
            <span className="text-title-md">In stock only</span>
            <input
              type="checkbox"
              checked={filters.inStockOnly}
              onChange={(e) =>
                onChangeFilters({ ...filters, inStockOnly: e.target.checked })
              }
              style={{
                width: "18px",
                height: "18px",
                accentColor: "var(--color-primary)",
              }}
            />
          </label>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "10px", marginTop: "4px" }}>
            <button
              type="button"
              onClick={onReset}
              style={{
                borderRadius: "12px",
                border: "1px solid var(--color-outline-variant)",
                background: "#ffffff",
                padding: "13px",
                fontWeight: 700,
                cursor: "pointer",
              }}
              className="text-label-lg"
            >
              Reset
            </button>
            <button type="button" className="btn-primary" onClick={onClose}>
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
