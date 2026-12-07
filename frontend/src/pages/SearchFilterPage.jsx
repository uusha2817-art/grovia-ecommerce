import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import AppShell from "../components/AppShell";
import EmptyState from "../components/EmptyState";
import FilterSheet from "../components/FilterSheet";
import ProductCard from "../components/ProductCard";
import { useStore } from "../context/StoreContext";
import { productsApi } from "../services/api";

const DEFAULT_FILTERS = {
  categorySlug: "",
  minPrice: "",
  maxPrice: "",
  minDiscount: 0,
  inStockOnly: false,
  sort: "popularity",
};

export default function SearchFilterPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStore();

  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_FILTERS,
    categorySlug: searchParams.get("category") || "",
    minDiscount: Number(searchParams.get("discount") || 0),
    sort: searchParams.get("sort") || "popularity",
  }));
  const [sheetOpen, setSheetOpen] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const qParam = searchParams.get("q");
    const catParam = searchParams.get("category");
    const discParam = searchParams.get("discount");
    const sortParam = searchParams.get("sort");
    if (qParam !== null) setQuery(qParam);
    setFilters((prev) => ({
      ...prev,
      categorySlug: catParam !== null ? catParam : prev.categorySlug,
      minDiscount: discParam !== null ? Number(discParam) : prev.minDiscount,
      sort: sortParam !== null ? sortParam : prev.sort,
    }));
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      productsApi
        .list({
          q: query.trim() || undefined,
          category_slug: filters.categorySlug || undefined,
          min_price:
            filters.minPrice !== "" ? Number(filters.minPrice) : undefined,
          max_price:
            filters.maxPrice !== "" ? Number(filters.maxPrice) : undefined,
          min_discount:
            filters.minDiscount > 0 ? filters.minDiscount : undefined,
          in_stock: filters.inStockOnly ? true : undefined,
          sort: filters.sort,
        })
        .then((data) => {
          if (active) setResults(data);
        })
        .catch(() => {
          if (active) setResults([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, filters]);

  const resetAll = () => {
    setQuery("");
    setFilters(DEFAULT_FILTERS);
    setSearchParams({});
  };

  const activeCategoryName =
    categories.find((c) => c.slug === filters.categorySlug)?.name || "";

  const sortLabelMap = {
    popularity: "Popular",
    price_asc: "Price: Low-High",
    price_desc: "Price: High-Low",
    newest: "Newest",
  };

  return (
    <AppShell
      customHeader={
        <header
          className="grovia-header"
          style={{ display: "flex", flexDirection: "column", gap: "10px" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div className="g-input-wrap" style={{ flex: 1 }}>
              <span className="g-input-icon">
                <Search size={18} />
              </span>
              <input
                type="search"
                className="g-input with-icon"
                placeholder="Search groceries..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search groceries"
                style={{ paddingTop: "10px", paddingBottom: "10px" }}
              />
            </div>
            <button
              type="button"
              className="chip"
              onClick={() => setSheetOpen(true)}
              style={{ height: "42px", borderRadius: "12px" }}
            >
              <SlidersHorizontal size={16} color="#176B45" />
              Filters
            </button>
          </div>

          <div className="chip-row">
            <button
              type="button"
              className={`chip ${filters.categorySlug === "" ? "active" : ""}`}
              onClick={() => setFilters({ ...filters, categorySlug: "" })}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`chip ${
                  filters.categorySlug === cat.slug ? "active" : ""
                }`}
                onClick={() =>
                  setFilters({ ...filters, categorySlug: cat.slug })
                }
              >
                {cat.name}
              </button>
            ))}
          </div>
        </header>
      }
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <span
          className="text-body-md tabular-nums"
          style={{ color: "var(--color-on-surface-variant)" }}
        >
          {loading
            ? "Searching..."
            : `${results.length} ${results.length === 1 ? "product" : "products"} found`}
        </span>

        <button
          type="button"
          className="chip"
          onClick={() => setSheetOpen(true)}
          style={{ padding: "5px 11px" }}
        >
          Sort: {sortLabelMap[filters.sort]}
        </button>
      </div>

      {(activeCategoryName ||
        filters.minDiscount > 0 ||
        filters.inStockOnly ||
        filters.minPrice ||
        filters.maxPrice) && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {activeCategoryName && (
            <span
              className="chip"
              style={{
                background: "var(--color-primary-container)",
                color: "var(--color-on-primary-container)",
                border: "none",
              }}
            >
              {activeCategoryName}
              <button
                type="button"
                aria-label="Remove category filter"
                onClick={() => setFilters({ ...filters, categorySlug: "" })}
                style={{
                  border: "none",
                  background: "transparent",
                  padding: 0,
                  display: "inline-flex",
                  cursor: "pointer",
                }}
              >
                <X size={14} />
              </button>
            </span>
          )}
          {filters.minDiscount > 0 && (
            <span
              className="chip"
              style={{
                background: "var(--color-primary-container)",
                color: "var(--color-on-primary-container)",
                border: "none",
              }}
            >
              {filters.minDiscount}%+ Off
              <button
                type="button"
                aria-label="Remove discount filter"
                onClick={() => setFilters({ ...filters, minDiscount: 0 })}
                style={{
                  border: "none",
                  background: "transparent",
                  padding: 0,
                  display: "inline-flex",
                  cursor: "pointer",
                }}
              >
                <X size={14} />
              </button>
            </span>
          )}
          {filters.inStockOnly && (
            <span
              className="chip"
              style={{
                background: "var(--color-primary-container)",
                color: "var(--color-on-primary-container)",
                border: "none",
              }}
            >
              In Stock
              <button
                type="button"
                aria-label="Remove stock filter"
                onClick={() => setFilters({ ...filters, inStockOnly: false })}
                style={{
                  border: "none",
                  background: "transparent",
                  padding: 0,
                  display: "inline-flex",
                  cursor: "pointer",
                }}
              >
                <X size={14} />
              </button>
            </span>
          )}
          {(filters.minPrice || filters.maxPrice) && (
            <span
              className="chip"
              style={{
                background: "var(--color-primary-container)",
                color: "var(--color-on-primary-container)",
                border: "none",
              }}
            >
              ${filters.minPrice || "0"} – ${filters.maxPrice || "Any"}
              <button
                type="button"
                aria-label="Remove price filter"
                onClick={() =>
                  setFilters({ ...filters, minPrice: "", maxPrice: "" })
                }
                style={{
                  border: "none",
                  background: "transparent",
                  padding: 0,
                  display: "inline-flex",
                  cursor: "pointer",
                }}
              >
                <X size={14} />
              </button>
            </span>
          )}
        </div>
      )}

      {!loading && results.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching groceries"
          description="Try another search term or clear your active filters to see all available products."
          actionLabel="Clear all filters"
          onAction={resetAll}
        />
      ) : (
        <div className="product-grid-2">
          {results.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        categories={categories}
        filters={filters}
        onChangeFilters={setFilters}
        onReset={resetAll}
      />
    </AppShell>
  );
}
