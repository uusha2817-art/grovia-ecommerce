import axios from "axios";

const DEFAULT_API_BASE_URL = import.meta.env.PROD
  ? "https://grovia-ecommerce.onrender.com"
  : "http://127.0.0.1:8000";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  DEFAULT_API_BASE_URL;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

export function getAuthHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function extractErrorMessage(err, fallback = "Something went wrong.") {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  return err?.message || fallback;
}

export function formatMoney(value) {
  const num = Number(value || 0);
  return `$${num.toFixed(2)}`;
}

export function resolveImageUrl(url) {
  if (!url) return "/images/strawberries.jpg";
  if (url.startsWith("/uploads/")) return `${API_BASE_URL}${url}`;
  return url;
}

export const authApi = {
  register: (payload) =>
    apiClient.post("/api/auth/register", payload).then((r) => r.data),
  login: (payload) =>
    apiClient.post("/api/auth/login", payload).then((r) => r.data),
  adminLogin: (payload) =>
    apiClient.post("/api/auth/admin/login", payload).then((r) => r.data),
  me: (token) =>
    apiClient
      .get("/api/auth/me", { headers: getAuthHeaders(token) })
      .then((r) => r.data),
};

export const usersApi = {
  getProfile: (token) =>
    apiClient
      .get("/api/users/profile", { headers: getAuthHeaders(token) })
      .then((r) => r.data),
  updateProfile: (token, payload) =>
    apiClient
      .put("/api/users/profile", payload, { headers: getAuthHeaders(token) })
      .then((r) => r.data),
};

export const categoriesApi = {
  list: () => apiClient.get("/api/categories").then((r) => r.data),
  getProductsBySlug: (slug) =>
    apiClient.get(`/api/categories/${slug}/products`).then((r) => r.data),
};

export const productsApi = {
  list: (params = {}) => {
    const clean = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== "" && v !== null && v !== undefined && v !== false) {
        clean[k] = v;
      }
    });
    return apiClient.get("/api/products", { params: clean }).then((r) => r.data);
  },
  getById: (id) =>
    apiClient.get(`/api/products/${id}`).then((r) => r.data),
};

export const cartApi = {
  get: (token) =>
    apiClient
      .get("/api/cart", { headers: getAuthHeaders(token) })
      .then((r) => r.data),
  addItem: (token, product_id, quantity = 1) =>
    apiClient
      .post(
        "/api/cart/items",
        { product_id, quantity },
        { headers: getAuthHeaders(token) }
      )
      .then((r) => r.data),
  updateItem: (token, product_id, quantity) =>
    apiClient
      .patch(
        `/api/cart/items/${product_id}`,
        { quantity },
        { headers: getAuthHeaders(token) }
      )
      .then((r) => r.data),
  removeItem: (token, product_id) =>
    apiClient
      .delete(`/api/cart/items/${product_id}`, {
        headers: getAuthHeaders(token),
      })
      .then((r) => r.data),
  merge: (token, items) =>
    apiClient
      .post(
        "/api/cart/merge",
        { items },
        { headers: getAuthHeaders(token) }
      )
      .then((r) => r.data),
  clear: (token) =>
    apiClient
      .delete("/api/cart", { headers: getAuthHeaders(token) })
      .then((r) => r.data),
};

export const ordersApi = {
  place: (token, payload) =>
    apiClient
      .post("/api/orders", payload, { headers: getAuthHeaders(token) })
      .then((r) => r.data),
  list: (token) =>
    apiClient
      .get("/api/orders", { headers: getAuthHeaders(token) })
      .then((r) => r.data),
  getById: (token, orderId) =>
    apiClient
      .get(`/api/orders/${orderId}`, { headers: getAuthHeaders(token) })
      .then((r) => r.data),
  cancel: (token, orderId) =>
    apiClient
      .post(
        `/api/orders/${orderId}/cancel`,
        {},
        { headers: getAuthHeaders(token) }
      )
      .then((r) => r.data),
};

export const adminApi = {
  dashboard: (token) =>
    apiClient
      .get("/api/admin/dashboard", { headers: getAuthHeaders(token) })
      .then((r) => r.data),
  uploadImage: (token, file) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient
      .post("/api/admin/upload-image", form, {
        headers: {
          ...getAuthHeaders(token),
          "Content-Type": "multipart/form-data",
        },
      })
      .then((r) => r.data);
  },
  listCategories: (token) =>
    apiClient
      .get("/api/admin/categories", { headers: getAuthHeaders(token) })
      .then((r) => r.data),
  createCategory: (token, payload) =>
    apiClient
      .post("/api/admin/categories", payload, {
        headers: getAuthHeaders(token),
      })
      .then((r) => r.data),
  updateCategory: (token, id, payload) =>
    apiClient
      .put(`/api/admin/categories/${id}`, payload, {
        headers: getAuthHeaders(token),
      })
      .then((r) => r.data),
  deleteCategory: (token, id) =>
    apiClient
      .delete(`/api/admin/categories/${id}`, {
        headers: getAuthHeaders(token),
      })
      .then((r) => r.data),
  listProducts: (token, params = {}) =>
    apiClient
      .get("/api/admin/products", {
        params,
        headers: getAuthHeaders(token),
      })
      .then((r) => r.data),
  createProduct: (token, payload) =>
    apiClient
      .post("/api/admin/products", payload, {
        headers: getAuthHeaders(token),
      })
      .then((r) => r.data),
  updateProduct: (token, id, payload) =>
    apiClient
      .put(`/api/admin/products/${id}`, payload, {
        headers: getAuthHeaders(token),
      })
      .then((r) => r.data),
  deleteProduct: (token, id) =>
    apiClient
      .delete(`/api/admin/products/${id}`, {
        headers: getAuthHeaders(token),
      })
      .then((r) => r.data),
  listOrders: (token, status) =>
    apiClient
      .get("/api/admin/orders", {
        params: status && status !== "All" ? { status } : {},
        headers: getAuthHeaders(token),
      })
      .then((r) => r.data),
  updateOrderStatus: (token, id, status) =>
    apiClient
      .patch(
        `/api/admin/orders/${id}/status`,
        { status },
        { headers: getAuthHeaders(token) }
      )
      .then((r) => r.data),
};
