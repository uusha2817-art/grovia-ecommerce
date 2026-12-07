import { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import CategoryTile from "../components/CategoryTile";
import ProductCard from "../components/ProductCard";
import { useStore } from "../context/StoreContext";
import { categoriesApi } from "../services/api";

export default function CategoriesPage() {
  const { categories } = useStore();
  const [selectedSlug, setSelectedSlug] = useState("");
  const [categoryProducts, setCategoryProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const selectedCategory = categories.find((c) => c.slug === selectedSlug);

  useEffect(() => {
    if (!selectedSlug) {
      setCategoryProducts([]);
      return;
    }
    let active = true;
    setLoading(true);
    categoriesApi
      .getProductsBySlug(selectedSlug)
      .then((data) => {
        if (active) setCategoryProducts(data);
      })
      .catch(() => {
        if (active) setCategoryProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSlug]);

  return (
    <AppShell headerTitle="Categories">
      <div className="chip-row">
        <button
          type="button"
          className={`chip ${selectedSlug === "" ? "active" : ""}`}
          onClick={() => setSelectedSlug("")}
        >
          All Aisles ({categories.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`chip ${selectedSlug === cat.slug ? "active" : ""}`}
            onClick={() => setSelectedSlug(cat.slug)}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {!selectedCategory ? (
        <div className="product-grid-2">
          {categories.map((cat) => (
            <CategoryTile
              key={cat.id}
              category={cat}
              count={cat.product_count}
            />
          ))}
        </div>
      ) : (
        <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div
            className="g-card"
            style={{
              padding: "14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background:
                selectedCategory.accent_bg || "var(--color-primary-container)",
            }}
          >
            <div>
              <h2 className="text-headline-sm" style={{ margin: 0 }}>
                {selectedCategory.name}
              </h2>
              <p
                className="text-body-sm"
                style={{
                  margin: "2px 0 0",
                  color: "var(--color-on-surface-variant)",
                }}
              >
                {selectedCategory.description}
              </p>
            </div>
            <span className="badge-status badge-success">
              {categoryProducts.length} items
            </span>
          </div>

          {loading ? (
            <div className="g-card" style={{ padding: "20px", textAlign: "center" }}>
              <span className="text-body-md">Loading {selectedCategory.name}...</span>
            </div>
          ) : (
            <div className="product-grid-2">
              {categoryProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      )}
    </AppShell>
  );
}
