import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  RefreshCw,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import AppShell from "../components/AppShell";
import BrandLogo from "../components/BrandLogo";
import EmptyState from "../components/EmptyState";
import FilterSheet from "../components/FilterSheet";
import ProductCard from "../components/ProductCard";
import { useStore } from "../context/StoreContext";
import {
  formatMoney,
  productsApi,
  resolveImageUrl,
} from "../services/api";

const DEFAULT_HOME_FILTERS = {
  categorySlug: "",
  minPrice: "",
  maxPrice: "",
  minDiscount: 0,
  inStockOnly: false,
  sort: "popularity",
};

export default function HomePage() {
  const {
    categories,
    products,
    catalogLoading,
    catalogError,
    refreshCatalog,
    cartDetails,
    user,
  } = useStore();
  const [filters, setFilters] = useState(DEFAULT_HOME_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [filtering, setFiltering] = useState(false);

  const hasActiveFilters = Boolean(
    filters.categorySlug ||
      filters.minPrice !== "" ||
      filters.maxPrice !== "" ||
      filters.minDiscount > 0 ||
      filters.inStockOnly ||
      filters.sort !== "popularity"
  );

  const activeFilterCount =
    (filters.categorySlug ? 1 : 0) +
    (filters.minPrice !== "" || filters.maxPrice !== "" ? 1 : 0) +
    (filters.minDiscount > 0 ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0) +
    (filters.sort !== "popularity" ? 1 : 0);

  useEffect(() => {
    if (!hasActiveFilters) {
      setFilteredProducts([]);
      return;
    }
    let active = true;
    setFiltering(true);
    productsApi
      .list({
        category_slug: filters.categorySlug || undefined,
        min_price: filters.minPrice !== "" ? Number(filters.minPrice) : undefined,
        max_price: filters.maxPrice !== "" ? Number(filters.maxPrice) : undefined,
        min_discount: filters.minDiscount > 0 ? filters.minDiscount : undefined,
        in_stock: filters.inStockOnly ? true : undefined,
        sort: filters.sort,
      })
      .then((data) => {
        if (active) setFilteredProducts(data);
      })
      .catch(() => {
        if (active) setFilteredProducts([]);
      })
      .finally(() => {
        if (active) setFiltering(false);
      });
    return () => {
      active = false;
    };
  }, [filters, hasActiveFilters]);

  const featuredProducts = products.filter((p) => p.is_featured);
  const produceProducts = products
    .filter(
      (p) =>
        p.category_slug === "fruits" || p.category_slug === "vegetables"
    )
    .slice(0, 4);
  const dairyBakeryProducts = products
    .filter(
      (p) =>
        p.category_slug === "dairy-breakfast" || p.category_slug === "bakery"
    )
    .slice(0, 4);
  const pantryHomeProducts = products
    .filter((p) =>
      ["snacks", "beverages", "personal-care", "household-essentials"].includes(
        p.category_slug
      )
    )
    .slice(0, 4);

  const resetFilters = () => {
    setFilters(DEFAULT_HOME_FILTERS);
  };

  const customHeader = (
    <header
      className="grovia-header"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "8px",
      }}
    >
      <BrandLogo />
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <span
          className="badge-status"
          style={{
            background: "var(--color-secondary)",
            color: "var(--color-on-secondary)",
          }}
        >
          <Clock size={12} />
          10 mins
        </span>
        <Link
          to={user ? "/orders" : "/auth"}
          className="chip"
          style={{ padding: "5px 11px" }}
        >
          {user ? user.full_name.split(" ")[0] : "Sign In"}
        </Link>
      </div>
    </header>
  );

  return (
    <AppShell customHeader={customHeader}>
      {/* Hero Promo Banner */}
      <section
        style={{
          borderRadius: "20px",
          background: "linear-gradient(135deg, #176B45 0%, #0E4D31 100%)",
          color: "#ffffff",
          padding: "18px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          boxShadow: "var(--shadow-card)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <span
            className="badge-discount"
            style={{ width: "fit-content", gap: "4px" }}
          >
            <Tag size={11} />
            FRESH MARKET DEALS
          </span>
          <h2 className="text-headline-md" style={{ margin: 0, color: "#fff" }}>
            Up to 25% off farm produce
          </h2>
          <p
            className="text-body-sm"
            style={{ margin: 0, color: "rgba(255,255,255,0.88)" }}
          >
            Hand-picked fruits, crisp greens &amp; daily dairy delivered fast.
          </p>
          <Link
            to="/search?discount=20"
            style={{
              marginTop: "2px",
              width: "fit-content",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "var(--color-secondary)",
              color: "var(--color-on-secondary)",
              padding: "8px 13px",
              borderRadius: "10px",
            }}
            className="text-label-md"
          >
            Shop offers <ArrowRight size={14} />
          </Link>
        </div>

        <img
          src="/images/strawberries.jpg"
          alt="Fresh produce basket"
          style={{
            width: "92px",
            height: "106px",
            borderRadius: "14px",
            objectFit: "cover",
            flexShrink: 0,
            border: "2px solid rgba(200, 229, 139, 0.55)",
          }}
        />
      </section>

      {catalogError ? (
        <EmptyState
          icon={RefreshCw}
          title="Unable to connect to store"
          description={catalogError}
          actionLabel="Retry"
          onAction={refreshCatalog}
        />
      ) : catalogLoading && products.length === 0 ? (
        <div className="g-card" style={{ padding: "24px", textAlign: "center" }}>
          <span className="text-body-md" style={{ color: "var(--color-on-surface-variant)" }}>
            Loading fresh groceries...
          </span>
        </div>
      ) : (
        <>
          {/* Categories Strip */}
          <section style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <h2 className="text-headline-sm" style={{ margin: 0 }}>
                Shop by Category
              </h2>
              <Link
                to="/categories"
                className="text-label-md"
                style={{ color: "var(--color-primary)" }}
              >
                See all
              </Link>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                gap: "10px",
              }}
            >
              {categories.slice(0, 8).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/search?category=${encodeURIComponent(cat.slug)}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "6px",
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      aspectRatio: "1 / 1",
                      borderRadius: "14px",
                      background:
                        cat.accent_bg || "var(--color-primary-container)",
                      border: "1px solid var(--color-outline-variant)",
                      overflow: "hidden",
                    }}
                  >
                    <img
                      src={resolveImageUrl(cat.image_url)}
                      alt={cat.name}
                      loading="lazy"
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  </div>
                  <span
                    className="text-label-sm"
                    style={{
                      color: "var(--color-on-surface)",
                      lineHeight: "13px",
                    }}
                  >
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Filter Bar near Product Section */}
          <section
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              padding: "10px 12px",
              borderRadius: "14px",
              background: "var(--color-surface-container-lowest)",
              border: "1px solid var(--color-outline-variant)",
              boxShadow: "var(--shadow-card)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
              <Sparkles size={17} color="#176B45" style={{ flexShrink: 0 }} />
              <span className="text-headline-sm">
                {hasActiveFilters
                  ? `Filtered (${filteredProducts.length})`
                  : "Browse Groceries"}
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-label-md"
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "var(--color-error)",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "3px",
                  }}
                >
                  <X size={14} /> Reset
                </button>
              )}
              <button
                type="button"
                className={`chip ${hasActiveFilters ? "active" : ""}`}
                onClick={() => setFilterOpen(true)}
                style={{
                  padding: "7px 13px",
                  borderColor: "var(--color-primary)",
                }}
              >
                <SlidersHorizontal size={15} />
                Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
              </button>
            </div>
          </section>

          {hasActiveFilters ? (
            filtering ? (
              <div className="g-card" style={{ padding: "20px", textAlign: "center" }}>
                <span className="text-body-md">Filtering groceries...</span>
              </div>
            ) : filteredProducts.length === 0 ? (
              <EmptyState
                icon={SlidersHorizontal}
                title="No groceries match your filters"
                description="Try adjusting price range, discount, or stock filters."
                actionLabel="Reset Filters"
                onAction={resetFilters}
              />
            ) : (
              <div className="product-grid-2">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )
          ) : (
            <>
              <section style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <h2 className="text-headline-sm" style={{ margin: 0 }}>
                    Featured Picks
                  </h2>
                  <Link
                    to="/search?sort=popularity"
                    className="text-label-md"
                    style={{ color: "var(--color-primary)" }}
                  >
                    View all
                  </Link>
                </div>
                <div className="horizontal-scroll">
                  {featuredProducts.map((product) => (
                    <ProductCard key={product.id} product={product} compactWidth />
                  ))}
                </div>
              </section>

              <section style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <h2 className="text-headline-sm" style={{ margin: 0 }}>
                    Fresh Fruits &amp; Vegetables
                  </h2>
                  <Link
                    to="/search?category=fruits"
                    className="text-label-md"
                    style={{ color: "var(--color-primary)" }}
                  >
                    More
                  </Link>
                </div>
                <div className="product-grid-2">
                  {produceProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>

              <section style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <h2 className="text-headline-sm" style={{ margin: 0 }}>
                    Dairy, Breakfast &amp; Bakery
                  </h2>
                  <Link
                    to="/search?category=dairy-breakfast"
                    className="text-label-md"
                    style={{ color: "var(--color-primary)" }}
                  >
                    More
                  </Link>
                </div>
                <div className="product-grid-2">
                  {dairyBakeryProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>

              <section style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <h2 className="text-headline-sm" style={{ margin: 0 }}>
                    Snacks, Drinks &amp; Essentials
                  </h2>
                  <Link
                    to="/search"
                    className="text-label-md"
                    style={{ color: "var(--color-primary)" }}
                  >
                    Browse all
                  </Link>
                </div>
                <div className="product-grid-2">
                  {pantryHomeProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            </>
          )}
        </>
      )}

      {cartDetails.totalItems > 0 && (
        <div
          style={{
            position: "fixed",
            bottom: "82px",
            left: "50%",
            transform: "translateX(-50%)",
            width: "calc(100% - 32px)",
            maxWidth: "398px",
            zIndex: 35,
          }}
        >
          <Link
            to="/cart"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "var(--color-primary)",
              color: "#ffffff",
              padding: "11px 14px",
              borderRadius: "14px",
              boxShadow: "0 8px 20px rgba(23, 107, 69, 0.28)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <ShoppingBag size={18} />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span className="text-label-md tabular-nums">
                  {cartDetails.totalItems}{" "}
                  {cartDetails.totalItems === 1 ? "item" : "items"} •{" "}
                  {formatMoney(cartDetails.totalAmount)}
                </span>
                {cartDetails.totalDiscount > 0 && (
                  <span
                    className="text-body-sm tabular-nums"
                    style={{ color: "var(--color-secondary)" }}
                  >
                    Saving {formatMoney(cartDetails.totalDiscount)}
                  </span>
                )}
              </div>
            </div>
            <span
              className="text-label-md"
              style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
            >
              View Cart <ArrowRight size={15} />
            </span>
          </Link>
        </div>
      )}

      <FilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        categories={categories}
        filters={filters}
        onChangeFilters={setFilters}
        onReset={resetFilters}
      />
    </AppShell>
  );
}
