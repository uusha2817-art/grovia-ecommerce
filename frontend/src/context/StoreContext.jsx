import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  adminApi,
  authApi,
  cartApi,
  categoriesApi,
  extractErrorMessage,
  ordersApi,
  productsApi,
  usersApi,
} from "../services/api";

const StoreContext = createContext(null);

const STORAGE_KEYS = {
  GUEST_CART: "grovia_guest_cart_v1",
  CUSTOMER_TOKEN: "grovia_customer_token_v1",
  ADMIN_TOKEN: "grovia_admin_token_v1",
};

function readGuestCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GUEST_CART);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function StoreProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");

  const [customerToken, setCustomerToken] = useState(
    () => localStorage.getItem(STORAGE_KEYS.CUSTOMER_TOKEN) || ""
  );
  const [user, setUser] = useState(null);

  const [adminToken, setAdminToken] = useState(
    () => localStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN) || ""
  );
  const [adminUser, setAdminUser] = useState(null);

  const [guestCart, setGuestCart] = useState(readGuestCart);
  const [serverCart, setServerCart] = useState(null);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [toastMessage, setToastMessage] = useState("");

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(""), 2500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GUEST_CART, JSON.stringify(guestCart));
  }, [guestCart]);

  const refreshCatalog = useCallback(async () => {
    try {
      setCatalogLoading(true);
      setCatalogError("");
      const [cats, prods] = await Promise.all([
        categoriesApi.list(),
        productsApi.list({ sort: "popularity" }),
      ]);
      setCategories(cats);
      setProducts(prods);
    } catch (err) {
      setCatalogError(
        extractErrorMessage(err, "Unable to load Grovia catalog from server.")
      );
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  const refreshOrders = useCallback(async () => {
    if (!customerToken) {
      setOrders([]);
      return;
    }
    try {
      setOrdersLoading(true);
      const data = await ordersApi.list(customerToken);
      setOrders(data);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, [customerToken]);

  const refreshServerCart = useCallback(async () => {
    if (!customerToken) {
      setServerCart(null);
      return;
    }
    try {
      const data = await cartApi.get(customerToken);
      setServerCart(data);
    } catch {
      setServerCart(null);
    }
  }, [customerToken]);

  // Restore customer session
  useEffect(() => {
    if (!customerToken) {
      setUser(null);
      setServerCart(null);
      setOrders([]);
      return;
    }
    let active = true;
    authApi
      .me(customerToken)
      .then((profile) => {
        if (!active) return;
        if (profile.role !== "customer") {
          localStorage.removeItem(STORAGE_KEYS.CUSTOMER_TOKEN);
          setCustomerToken("");
          return;
        }
        setUser(profile);
        refreshServerCart();
        refreshOrders();
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem(STORAGE_KEYS.CUSTOMER_TOKEN);
        setCustomerToken("");
        setUser(null);
      });
    return () => {
      active = false;
    };
  }, [customerToken, refreshServerCart, refreshOrders]);

  // Restore admin session
  useEffect(() => {
    if (!adminToken) {
      setAdminUser(null);
      return;
    }
    let active = true;
    authApi
      .me(adminToken)
      .then((profile) => {
        if (!active) return;
        if (profile.role !== "admin") {
          localStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
          setAdminToken("");
          return;
        }
        setAdminUser(profile);
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
        setAdminToken("");
        setAdminUser(null);
      });
    return () => {
      active = false;
    };
  }, [adminToken]);

  const cartDetails = useMemo(() => {
    if (customerToken && serverCart) {
      return {
        items: serverCart.items.map((i) => ({
          ...i,
          id: i.product_id,
        })),
        totalItems: serverCart.total_items,
        subtotalMrp: serverCart.subtotal_mrp,
        totalDiscount: serverCart.total_discount,
        totalAmount: serverCart.total_amount,
      };
    }

    const items = [];
    let totalItems = 0;
    let subtotalMrp = 0;
    let totalAmount = 0;

    for (const entry of guestCart) {
      const p =
        products.find((prod) => prod.id === entry.product_id) || entry.snapshot;
      if (!p) continue;
      const qty = Math.min(entry.quantity, Math.max(1, p.stock_quantity));
      const lineMrp = +(p.mrp * qty).toFixed(2);
      const lineTotal = +(p.selling_price * qty).toFixed(2);
      totalItems += qty;
      subtotalMrp += lineMrp;
      totalAmount += lineTotal;
      items.push({
        ...p,
        product_id: p.id,
        quantity: qty,
        line_mrp: lineMrp,
        line_total: lineTotal,
      });
    }

    const totalDiscount = Math.max(0, +(subtotalMrp - totalAmount).toFixed(2));
    return {
      items,
      totalItems,
      subtotalMrp: +subtotalMrp.toFixed(2),
      totalDiscount,
      totalAmount: +totalAmount.toFixed(2),
    };
  }, [customerToken, serverCart, guestCart, products]);

  const getCartQuantity = useCallback(
    (productId) => {
      const found = cartDetails.items.find(
        (i) => (i.product_id || i.id) === productId
      );
      return found ? found.quantity : 0;
    },
    [cartDetails]
  );

  const addToCart = async (product, qty = 1) => {
    if (!product || product.stock_quantity <= 0) {
      showToast("This item is currently out of stock");
      return;
    }

    if (customerToken) {
      try {
        const updated = await cartApi.addItem(customerToken, product.id, qty);
        setServerCart(updated);
        showToast(`Added ${product.name} to cart`);
      } catch (err) {
        showToast(extractErrorMessage(err, "Unable to add to cart"));
      }
      return;
    }

    setGuestCart((prev) => {
      const idx = prev.findIndex((i) => i.product_id === product.id);
      if (idx === -1) {
        const nextQty = Math.min(qty, product.stock_quantity);
        showToast(`Added ${product.name} to cart`);
        return [
          ...prev,
          { product_id: product.id, quantity: nextQty, snapshot: product },
        ];
      }
      const nextQty = prev[idx].quantity + qty;
      if (nextQty > product.stock_quantity) {
        showToast(`Only ${product.stock_quantity} available in stock`);
        return prev;
      }
      const copy = [...prev];
      copy[idx] = { ...copy[idx], quantity: nextQty, snapshot: product };
      showToast(`Updated ${product.name} (${nextQty})`);
      return copy;
    });
  };

  const updateCartQuantity = async (productId, nextQty) => {
    if (customerToken) {
      try {
        const updated = await cartApi.updateItem(
          customerToken,
          productId,
          nextQty
        );
        setServerCart(updated);
      } catch (err) {
        showToast(extractErrorMessage(err, "Unable to update quantity"));
      }
      return;
    }

    const product = products.find((p) => p.id === productId);
    if (nextQty <= 0) {
      setGuestCart((prev) => prev.filter((i) => i.product_id !== productId));
      return;
    }
    if (product && nextQty > product.stock_quantity) {
      showToast(`Only ${product.stock_quantity} left in stock`);
      return;
    }
    setGuestCart((prev) =>
      prev.map((i) =>
        i.product_id === productId ? { ...i, quantity: nextQty } : i
      )
    );
  };

  const removeFromCart = async (productId) => {
    if (customerToken) {
      try {
        const updated = await cartApi.removeItem(customerToken, productId);
        setServerCart(updated);
      } catch (err) {
        showToast(extractErrorMessage(err, "Unable to remove item"));
      }
      return;
    }
    setGuestCart((prev) => prev.filter((i) => i.product_id !== productId));
  };

  const clearCart = async () => {
    if (customerToken) {
      try {
        const updated = await cartApi.clear(customerToken);
        setServerCart(updated);
      } catch (err) {
        showToast(extractErrorMessage(err, "Unable to clear cart"));
      }
      return;
    }
    setGuestCart([]);
  };

  const _syncGuestCartOnAuth = async (token) => {
    if (guestCart.length > 0) {
      const merged = await cartApi.merge(
        token,
        guestCart.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
        }))
      );
      setServerCart(merged);
      setGuestCart([]);
    } else {
      const loaded = await cartApi.get(token);
      setServerCart(loaded);
    }
  };

  const loginCustomer = async ({ email, password }) => {
    const res = await authApi.login({ email, password });
    localStorage.setItem(STORAGE_KEYS.CUSTOMER_TOKEN, res.access_token);
    setCustomerToken(res.access_token);
    setUser(res.user);
    await _syncGuestCartOnAuth(res.access_token);
    showToast(`Welcome back, ${res.user.full_name.split(" ")[0]}`);
    return res.user;
  };

  const registerCustomer = async ({ full_name, email, phone, password }) => {
    const res = await authApi.register({ full_name, email, phone, password });
    localStorage.setItem(STORAGE_KEYS.CUSTOMER_TOKEN, res.access_token);
    setCustomerToken(res.access_token);
    setUser(res.user);
    await _syncGuestCartOnAuth(res.access_token);
    showToast("Account created! Your cart is preserved.");
    return res.user;
  };

  const updateProfile = async ({ full_name, phone }) => {
    const updated = await usersApi.updateProfile(customerToken, {
      full_name,
      phone,
    });
    setUser(updated);
    showToast("Profile updated");
    return updated;
  };

  const logoutCustomer = () => {
    localStorage.removeItem(STORAGE_KEYS.CUSTOMER_TOKEN);
    setCustomerToken("");
    setUser(null);
    setServerCart(null);
    setOrders([]);
    showToast("Signed out");
  };

  const placeOrder = async ({ customerName, customerPhone, idempotencyKey }) => {
    const order = await ordersApi.place(customerToken, {
      customer_name: customerName,
      customer_phone: customerPhone,
      idempotency_key: idempotencyKey,
    });
    setOrders((prev) => [order, ...prev]);
    await Promise.all([refreshServerCart(), refreshCatalog()]);
    showToast(`Order ${order.order_number} placed!`);
    return order;
  };

  const cancelOrder = async (orderId) => {
    const updated = await ordersApi.cancel(customerToken, orderId);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    await refreshCatalog();
    showToast(`Order ${updated.order_number} cancelled`);
    return updated;
  };

  const loginAdmin = async (email, password) => {
    const res = await authApi.adminLogin({ email, password });
    localStorage.setItem(STORAGE_KEYS.ADMIN_TOKEN, res.access_token);
    setAdminToken(res.access_token);
    setAdminUser(res.user);
    showToast("Signed in to Admin Panel");
    return res.user;
  };

  const logoutAdmin = () => {
    localStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
    setAdminToken("");
    setAdminUser(null);
    showToast("Admin signed out");
  };

  const value = {
    categories,
    products,
    catalogLoading,
    catalogError,
    refreshCatalog,
    cartDetails,
    getCartQuantity,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    customerToken,
    user,
    loginCustomer,
    registerCustomer,
    updateProfile,
    logoutCustomer,
    orders,
    ordersLoading,
    refreshOrders,
    placeOrder,
    cancelOrder,
    adminToken,
    adminUser,
    loginAdmin,
    logoutAdmin,
    adminApi,
    toastMessage,
    showToast,
  };

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
