import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Edit3,
  FolderTree,
  LogOut,
  Package,
  Plus,
  ShoppingCart,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import AppShell from "../../components/AppShell";
import { StatusBadge } from "../../components/StatusBadge";
import { useStore } from "../../context/StoreContext";
import {
  extractErrorMessage,
  formatMoney,
  resolveImageUrl,
} from "../../services/api";
import AdminLoginPage from "./AdminLoginPage";

const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Delivered",
  "Cancelled",
];

const EMPTY_PRODUCT_FORM = {
  id: null,
  name: "",
  unit: "250 g pack",
  category_id: 1,
  mrp: "",
  selling_price: "",
  stock_quantity: "20",
  description: "",
  image_url: "/images/strawberries.jpg",
  is_available: true,
  is_featured: false,
};

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const {
    adminToken,
    adminUser,
    logoutAdmin,
    adminApi,
    refreshCatalog,
    showToast,
  } = useStore();

  const [tab, setTab] = useState("overview");
  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  const [productQuery, setProductQuery] = useState("");
  const [orderFilter, setOrderFilter] = useState("All");
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [productError, setProductError] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState({
    id: null,
    name: "",
    description: "",
    image_url: "/images/broccoli.jpg",
  });
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadAdminData = useCallback(async () => {
    if (!adminToken) return;
    try {
      setLoading(true);
      const [dash, prods, cats, ords] = await Promise.all([
        adminApi.dashboard(adminToken),
        adminApi.listProducts(adminToken),
        adminApi.listCategories(adminToken),
        adminApi.listOrders(adminToken),
      ]);
      setDashboard(dash);
      setProducts(prods);
      setCategories(cats);
      setOrders(ords);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load admin data"));
    } finally {
      setLoading(false);
    }
  }, [adminToken, adminApi, showToast]);

  useEffect(() => {
    if (adminToken && adminUser) {
      loadAdminData();
    }
  }, [adminToken, adminUser, loadAdminData]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category_name.toLowerCase().includes(q)
    );
  }, [products, productQuery]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === "All") return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  if (!adminToken || !adminUser) {
    return <AdminLoginPage />;
  }

  const lowStock = dashboard?.low_stock_products || [];

  const openAddProduct = () => {
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      category_id: categories[0]?.id || 1,
    });
    setProductError("");
    setProductModalOpen(true);
  };

  const openEditProduct = (p) => {
    setProductForm({
      id: p.id,
      name: p.name,
      unit: p.unit,
      category_id: p.category_id,
      mrp: String(p.mrp),
      selling_price: String(p.selling_price),
      stock_quantity: String(p.stock_quantity),
      description: p.description || "",
      image_url: p.image_url,
      is_available: Boolean(p.is_available),
      is_featured: Boolean(p.is_featured),
    });
    setProductError("");
    setProductModalOpen(true);
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingImage(true);
      const res = await adminApi.uploadImage(adminToken, file);
      setProductForm((prev) => ({ ...prev, image_url: res.image_url }));
      showToast("Image uploaded");
    } catch (err) {
      showToast(extractErrorMessage(err, "Image upload failed"));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setProductError("");
    const mrp = Number(productForm.mrp);
    const price = Number(productForm.selling_price);
    const stock = Number(productForm.stock_quantity);

    if (productForm.name.trim().length < 2) {
      setProductError("Product name is required.");
      return;
    }
    if (!mrp || mrp <= 0 || !price || price <= 0) {
      setProductError("Enter valid MRP and selling price.");
      return;
    }
    if (price > mrp) {
      setProductError("Selling price cannot exceed MRP.");
      return;
    }
    if (Number.isNaN(stock) || stock < 0) {
      setProductError("Stock quantity cannot be negative.");
      return;
    }

    const payload = {
      category_id: Number(productForm.category_id),
      name: productForm.name.trim(),
      unit: productForm.unit.trim() || "1 pack",
      description: productForm.description.trim(),
      image_url: productForm.image_url,
      mrp,
      selling_price: price,
      stock_quantity: stock,
      is_available: productForm.is_available,
      is_featured: productForm.is_featured,
    };

    try {
      if (productForm.id) {
        await adminApi.updateProduct(adminToken, productForm.id, payload);
        showToast("Product updated");
      } else {
        await adminApi.createProduct(adminToken, payload);
        showToast("Product added");
      }
      setProductModalOpen(false);
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (err) {
      setProductError(extractErrorMessage(err, "Unable to save product"));
    }
  };

  const handleDeleteProduct = async (productId) => {
    try {
      await adminApi.deleteProduct(adminToken, productId);
      showToast("Product deleted");
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (err) {
      showToast(extractErrorMessage(err, "Unable to delete product"));
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (categoryForm.name.trim().length < 2) return;
    const payload = {
      name: categoryForm.name.trim(),
      description: categoryForm.description.trim(),
      image_url: categoryForm.image_url,
    };
    try {
      if (categoryForm.id) {
        await adminApi.updateCategory(adminToken, categoryForm.id, payload);
        showToast("Category updated");
      } else {
        await adminApi.createCategory(adminToken, payload);
        showToast("Category added");
      }
      setCategoryModalOpen(false);
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (err) {
      showToast(extractErrorMessage(err, "Unable to save category"));
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    try {
      await adminApi.deleteCategory(adminToken, categoryId);
      showToast("Category deleted");
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (err) {
      showToast(extractErrorMessage(err, "Unable to delete category"));
    }
  };

  const handleUpdateOrderStatus = async (orderId, nextStatus) => {
    try {
      const updated = await adminApi.updateOrderStatus(
        adminToken,
        orderId,
        nextStatus
      );
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      if (selectedOrder?.id === orderId) setSelectedOrder(updated);
      showToast(`Order marked as ${nextStatus}`);
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (err) {
      showToast(extractErrorMessage(err, "Unable to update order status"));
    }
  };

  return (
    <AppShell
      headerTitle="Admin Dashboard"
      showBack
      onBack={() => navigate("/")}
      showBottomNav={false}
      headerRight={
        <button
          type="button"
          className="btn-icon"
          aria-label="Admin sign out"
          onClick={logoutAdmin}
          title="Sign out"
        >
          <LogOut size={17} />
        </button>
      }
    >
      <div className="chip-row">
        {[
          { id: "overview", label: "Overview" },
          { id: "products", label: `Products (${products.length})` },
          { id: "categories", label: `Categories (${categories.length})` },
          { id: "orders", label: `Orders (${orders.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            className={`chip ${tab === item.id ? "active" : ""}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading && !dashboard ? (
        <div className="g-card" style={{ padding: "24px", textAlign: "center" }}>
          <span className="text-body-md">Loading admin console...</span>
        </div>
      ) : null}

      {tab === "overview" && dashboard && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div className="product-grid-2">
            <div className="g-card" style={{ padding: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span className="text-body-sm" style={{ color: "var(--color-on-surface-variant)" }}>
                  Products
                </span>
                <Package size={16} color="#176B45" />
              </div>
              <p className="text-headline-lg tabular-nums" style={{ margin: "6px 0 0" }}>
                {dashboard.total_products}
              </p>
            </div>

            <div className="g-card" style={{ padding: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span className="text-body-sm" style={{ color: "var(--color-on-surface-variant)" }}>
                  Categories
                </span>
                <FolderTree size={16} color="#176B45" />
              </div>
              <p className="text-headline-lg tabular-nums" style={{ margin: "6px 0 0" }}>
                {dashboard.total_categories}
              </p>
            </div>

            <div className="g-card" style={{ padding: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span className="text-body-sm" style={{ color: "var(--color-on-surface-variant)" }}>
                  Customers
                </span>
                <Users size={16} color="#176B45" />
              </div>
              <p className="text-headline-lg tabular-nums" style={{ margin: "6px 0 0" }}>
                {dashboard.total_customers}
              </p>
            </div>

            <div className="g-card" style={{ padding: "14px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span className="text-body-sm" style={{ color: "var(--color-on-surface-variant)" }}>
                  Orders
                </span>
                <ShoppingCart size={16} color="#176B45" />
              </div>
              <p className="text-headline-lg tabular-nums" style={{ margin: "6px 0 0" }}>
                {dashboard.total_orders}
              </p>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <button type="button" className="btn-primary" onClick={openAddProduct}>
              <Plus size={16} /> Add Product
            </button>
            <button
              type="button"
              onClick={() => {
                setCategoryForm({
                  id: null,
                  name: "",
                  description: "",
                  image_url: "/images/broccoli.jpg",
                });
                setCategoryModalOpen(true);
              }}
              style={{
                borderRadius: "12px",
                border: "1px solid var(--color-primary)",
                background: "var(--color-primary-container)",
                color: "var(--color-on-primary-container)",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                cursor: "pointer",
              }}
              className="text-label-lg"
            >
              <Plus size={16} /> Add Category
            </button>
          </div>

          {lowStock.length > 0 && (
            <section
              className="g-card"
              style={{
                padding: "14px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <h2
                className="text-headline-sm"
                style={{
                  margin: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <AlertTriangle size={17} color="#9A5B00" />
                Low &amp; Out of Stock ({lowStock.length})
              </h2>
              {lowStock.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingTop: "6px",
                    borderTop: "1px solid var(--color-outline-variant)",
                  }}
                >
                  <div>
                    <p className="text-title-md" style={{ margin: 0 }}>
                      {p.name}
                    </p>
                    <p
                      className="text-body-sm"
                      style={{
                        margin: 0,
                        color: "var(--color-on-surface-variant)",
                      }}
                    >
                      Stock: {p.stock_quantity}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="chip"
                    onClick={() => openEditProduct(p)}
                  >
                    Restock
                  </button>
                </div>
              ))}
            </section>
          )}
        </div>
      )}

      {tab === "products" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", gap: "8px" }}>
            <input
              type="search"
              className="g-input"
              placeholder="Search catalog..."
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
            />
            <button
              type="button"
              className="btn-primary"
              style={{ flexShrink: 0, padding: "0 14px" }}
              onClick={openAddProduct}
            >
              <Plus size={17} /> Add
            </button>
          </div>

          {filteredProducts.map((p) => (
            <article
              key={p.id}
              className="g-card"
              style={{
                padding: "12px",
                display: "flex",
                gap: "12px",
                alignItems: "center",
              }}
            >
              <img
                src={resolveImageUrl(p.image_url)}
                alt={p.name}
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "10px",
                  objectFit: "cover",
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  className="text-title-md"
                  style={{
                    margin: 0,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {p.name}
                </p>
                <p
                  className="text-body-sm tabular-nums"
                  style={{
                    margin: "2px 0 0",
                    color: "var(--color-on-surface-variant)",
                  }}
                >
                  {formatMoney(p.selling_price)} (MRP {formatMoney(p.mrp)}) •
                  Stock: {p.stock_quantity}
                </p>
                <span
                  className="text-label-sm"
                  style={{ color: "var(--color-primary)" }}
                >
                  {p.category_name} • {p.discount_percent}% OFF
                </span>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  className="btn-icon"
                  aria-label={`Edit ${p.name}`}
                  onClick={() => openEditProduct(p)}
                  style={{ width: "34px", height: "34px" }}
                >
                  <Edit3 size={15} />
                </button>
                <button
                  type="button"
                  className="btn-icon"
                  aria-label={`Delete ${p.name}`}
                  onClick={() => handleDeleteProduct(p.id)}
                  style={{
                    width: "34px",
                    height: "34px",
                    color: "var(--color-error)",
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === "categories" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setCategoryForm({
                id: null,
                name: "",
                description: "",
                image_url: "/images/broccoli.jpg",
              });
              setCategoryModalOpen(true);
            }}
          >
            <Plus size={17} /> Add New Category
          </button>

          {categories.map((cat) => (
            <article
              key={cat.id}
              className="g-card"
              style={{
                padding: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <img
                  src={resolveImageUrl(cat.image_url)}
                  alt={cat.name}
                  style={{
                    width: "46px",
                    height: "46px",
                    borderRadius: "10px",
                    objectFit: "cover",
                  }}
                />
                <div>
                  <p className="text-title-md" style={{ margin: 0 }}>
                    {cat.name}
                  </p>
                  <p
                    className="text-body-sm"
                    style={{
                      margin: 0,
                      color: "var(--color-on-surface-variant)",
                    }}
                  >
                    {cat.product_count} products • {cat.description}
                  </p>
                </div>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  className="btn-icon"
                  style={{ width: "34px", height: "34px" }}
                  aria-label={`Edit ${cat.name}`}
                  onClick={() => {
                    setCategoryForm({
                      id: cat.id,
                      name: cat.name,
                      description: cat.description,
                      image_url: cat.image_url,
                    });
                    setCategoryModalOpen(true);
                  }}
                >
                  <Edit3 size={15} />
                </button>
                <button
                  type="button"
                  className="btn-icon"
                  style={{
                    width: "34px",
                    height: "34px",
                    color: "var(--color-error)",
                  }}
                  aria-label={`Delete ${cat.name}`}
                  onClick={() => handleDeleteCategory(cat.id)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === "orders" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div className="chip-row">
            {["All", ...ORDER_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                className={`chip ${orderFilter === st ? "active" : ""}`}
                onClick={() => setOrderFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredOrders.map((order) => (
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
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <span className="text-mono-sm">{order.order_number}</span>
                  <p className="text-title-md" style={{ margin: "2px 0 0" }}>
                    {order.customer_name}
                  </p>
                  <p
                    className="text-body-sm"
                    style={{
                      margin: 0,
                      color: "var(--color-on-surface-variant)",
                    }}
                  >
                    {order.customer_phone}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <StatusBadge status={order.status} />
                  <p
                    className="text-label-lg tabular-nums"
                    style={{ margin: "6px 0 0" }}
                  >
                    {formatMoney(order.total_amount)}
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  paddingTop: "8px",
                  borderTop: "1px solid var(--color-outline-variant)",
                }}
              >
                <select
                  aria-label={`Update status for ${order.order_number}`}
                  value={order.status}
                  onChange={(e) =>
                    handleUpdateOrderStatus(order.id, e.target.value)
                  }
                  className="g-input"
                  style={{ padding: "8px 10px", fontSize: "13px", width: "auto" }}
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className="chip"
                  onClick={() => setSelectedOrder(order)}
                >
                  Order Details
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {productModalOpen && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setProductModalOpen(false)}
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "14px",
              }}
            >
              <h2 className="text-headline-md" style={{ margin: 0 }}>
                {productForm.id ? "Edit Product" : "Add New Product"}
              </h2>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setProductModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSaveProduct}
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <img
                  src={resolveImageUrl(productForm.image_url)}
                  alt="Preview"
                  style={{
                    width: "64px",
                    height: "64px",
                    borderRadius: "12px",
                    objectFit: "cover",
                    border: "1px solid var(--color-outline-variant)",
                  }}
                />
                <label
                  className="chip"
                  style={{ cursor: "pointer", padding: "9px 14px" }}
                >
                  <Upload size={15} color="#176B45" />
                  {uploadingImage ? "Uploading..." : "Upload Product Image"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    style={{ display: "none" }}
                  />
                </label>
              </div>

              <label className="g-field">
                <span className="text-label-md">Product name</span>
                <input
                  type="text"
                  className="g-input"
                  value={productForm.name}
                  onChange={(e) =>
                    setProductForm({ ...productForm, name: e.target.value })
                  }
                />
              </label>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <label className="g-field">
                  <span className="text-label-md">Category</span>
                  <select
                    className="g-input"
                    value={productForm.category_id}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        category_id: Number(e.target.value),
                      })
                    }
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="g-field">
                  <span className="text-label-md">Unit / Pack</span>
                  <input
                    type="text"
                    className="g-input"
                    value={productForm.unit}
                    onChange={(e) =>
                      setProductForm({ ...productForm, unit: e.target.value })
                    }
                  />
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                <label className="g-field">
                  <span className="text-label-md">MRP ($)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.1"
                    className="g-input"
                    value={productForm.mrp}
                    onChange={(e) =>
                      setProductForm({ ...productForm, mrp: e.target.value })
                    }
                  />
                </label>
                <label className="g-field">
                  <span className="text-label-md">Price ($)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.1"
                    className="g-input"
                    value={productForm.selling_price}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        selling_price: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="g-field">
                  <span className="text-label-md">Stock</span>
                  <input
                    type="number"
                    min="0"
                    className="g-input"
                    value={productForm.stock_quantity}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        stock_quantity: e.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <label className="g-field">
                <span className="text-label-md">Description</span>
                <textarea
                  rows={2}
                  className="g-input"
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      description: e.target.value,
                    })
                  }
                />
              </label>

              {productError && (
                <p
                  className="text-body-sm"
                  style={{ margin: 0, color: "var(--color-error)" }}
                >
                  {productError}
                </p>
              )}

              <button type="submit" className="btn-primary" style={{ width: "100%" }}>
                Save Product
              </button>
            </form>
          </div>
        </div>
      )}

      {categoryModalOpen && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setCategoryModalOpen(false)}
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "14px",
              }}
            >
              <h2 className="text-headline-md" style={{ margin: 0 }}>
                {categoryForm.id ? "Edit Category" : "Add Category"}
              </h2>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setCategoryModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={handleSaveCategory}
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <label className="g-field">
                <span className="text-label-md">Category name</span>
                <input
                  type="text"
                  className="g-input"
                  value={categoryForm.name}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, name: e.target.value })
                  }
                />
              </label>
              <label className="g-field">
                <span className="text-label-md">Short description</span>
                <input
                  type="text"
                  className="g-input"
                  value={categoryForm.description}
                  onChange={(e) =>
                    setCategoryForm({
                      ...categoryForm,
                      description: e.target.value,
                    })
                  }
                />
              </label>
              <button type="submit" className="btn-primary" style={{ width: "100%" }}>
                Save Category
              </button>
            </form>
          </div>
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
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
              }}
            >
              <h2 className="text-headline-md" style={{ margin: 0 }}>
                Order {selectedOrder.order_number}
              </h2>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setSelectedOrder(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <p className="text-body-md" style={{ margin: 0 }}>
                <strong>{selectedOrder.customer_name}</strong> •{" "}
                {selectedOrder.customer_phone}
              </p>
              {selectedOrder.items.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span className="text-body-md">
                    {item.quantity} × {item.product_name}
                  </span>
                  <span className="text-label-lg tabular-nums">
                    {formatMoney(item.line_total)}
                  </span>
                </div>
              ))}
              <div
                style={{
                  borderTop: "1px solid var(--color-outline-variant)",
                  paddingTop: "10px",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span className="text-headline-sm">Total</span>
                <span className="text-headline-md tabular-nums">
                  {formatMoney(selectedOrder.total_amount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
