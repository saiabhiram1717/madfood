(() => {
  "use strict";

  // Production-safe API configuration
  // In production, always use same-origin (/api) unless explicitly configured
  const configured = (window.MADFOOD_CONFIG && window.MADFOOD_CONFIG.API_BASE) || "";
  const currentOrigin = window.location && window.location.origin && window.location.origin !== "null" ? window.location.origin : "";
  
  // CRITICAL: Never use localhost in production
  // If running on file:// protocol, only use if explicitly configured
  const isProduction = currentOrigin && !currentOrigin.includes("localhost") && !currentOrigin.includes("127.0.0.1");
  const DEFAULT_API_BASE = isProduction ? currentOrigin : "http://localhost:5000";
  const API_BASE = configured || currentOrigin || DEFAULT_API_BASE;

  function getToken() {
    return localStorage.getItem("madfood_token") || "";
  }

  async function apiFetch(path, options = {}) {
    const url = /^https?:\/\//i.test(path) ? path : `${API_BASE}${path}`;
    const isFormData = options.body instanceof FormData;
    const headers = { ...(options.headers || {}) };

    if (!isFormData && !headers["Content-Type"]) headers["Content-Type"] = "application/json";

    const token = getToken();
    if (token && !headers.Authorization) headers.Authorization = `Bearer ${token}`;

    const request = { ...options, headers };
    if (!isFormData && request.body && typeof request.body !== "string") {
      request.body = JSON.stringify(request.body);
    }

    const response = await fetch(url, request);
    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json().catch(() => ({}))
      : await response.text();

    if (!response.ok) {
      const message = typeof data === "object"
        ? (data.message || data.error || `Request failed (${response.status})`)
        : data || `Request failed (${response.status})`;
      const error = new Error(message);
      error.status = response.status;
      error.data = data;
      throw error;
    }
    return data;
  }

  function setSession(data) {
    if (data?.token) localStorage.setItem("madfood_token", data.token);
    if (data?.user) localStorage.setItem("madfood_user", JSON.stringify(data.user));
    if (data?.restaurant) localStorage.setItem("madfood_restaurant", JSON.stringify(data.restaurant));
  }

  function clearSession() {
    ["madfood_token", "madfood_user", "madfood_restaurant"].forEach(k => localStorage.removeItem(k));
  }

  window.MadFoodAPI = Object.freeze({
    API_BASE,
    getToken,
    apiFetch,
    setSession,
    clearSession,
    auth: {
      login: body => apiFetch("/api/auth/login", { method: "POST", body }),
      register: body => apiFetch("/api/auth/register", { method: "POST", body }),
      requestOtp: body => apiFetch("/api/auth/request-otp", { method: "POST", body }),
      verifyOtp: body => apiFetch("/api/auth/verify-otp", { method: "POST", body }),
      me: () => apiFetch("/api/auth/me")
    },
    customer: {
      restaurants: q => apiFetch(`/api/restaurants${q ? `?${new URLSearchParams(q)}` : ""}`),
      menu: q => apiFetch(`/api/menu${q ? `?${new URLSearchParams(q)}` : ""}`),
      cart: () => apiFetch("/api/customer/cart"),
      addCart: body => apiFetch("/api/customer/cart", { method: "POST", body }),
      updateCart: (id, body) => apiFetch(`/api/customer/cart/${id}`, { method: "PATCH", body }),
      clearCart: () => apiFetch("/api/customer/cart", { method: "DELETE" }),
      profile: () => apiFetch("/api/customer/profile"),
      updateProfile: body => apiFetch("/api/customer/profile", { method: "PATCH", body }),
      loyalty: () => apiFetch("/api/customer/loyalty"),
      wallet: () => apiFetch("/api/customer/wallet"),
      coupons: () => apiFetch("/api/customer/coupons"),
      orders: () => apiFetch("/api/orders/mine"),
      createOrder: body => apiFetch("/api/orders", { method: "POST", body }),
      getOrder: id => apiFetch(`/api/orders/${id}`),
      cancelOrder: (id, reason) => apiFetch(`/api/orders/${id}/cancel`, { method: "PATCH", body: { reason } })
    },
    restaurant: {
      me: () => apiFetch("/api/restaurant/me"),
      dashboard: () => apiFetch("/api/restaurant/dashboard"),
      orders: () => apiFetch("/api/restaurant/orders"),
      updateOrder: (id, status) => apiFetch(`/api/restaurant/orders/${id}/status`, { method: "PATCH", body: { status } }),
      foods: q => apiFetch(`/api/food${q ? `?${new URLSearchParams(q)}` : ""}`),
      createFood: body => apiFetch("/api/food", { method: "POST", body }),
      updateFood: (id, body) => apiFetch(`/api/food/${id}`, { method: "PATCH", body }),
      deleteFood: id => apiFetch(`/api/food/${id}`, { method: "DELETE" })
    },
    admin: {
      dashboard: () => apiFetch("/api/admin/dashboard"),
      users: () => apiFetch("/api/admin/users"),
      restaurants: () => apiFetch("/api/admin/restaurants"),
      foods: () => apiFetch("/api/admin/foods"),
      orders: () => apiFetch("/api/admin/orders"),
      userStatus: (id, status) => apiFetch(`/api/admin/users/${id}/status`, { method: "PATCH", body: { status } }),
      restaurantStatus: (id, status) => apiFetch(`/api/admin/restaurants/${id}/status`, { method: "PATCH", body: { status } }),
      createCoupon: body => apiFetch("/api/admin/coupons", { method: "POST", body }),
      notify: body => apiFetch("/api/admin/notifications", { method: "POST", body })
    },
    delivery: {
      available: () => apiFetch("/api/delivery/available"),
      orders: () => apiFetch("/api/delivery/orders"),
      accept: id => apiFetch(`/api/delivery/orders/${id}/accept`, { method: "POST" }),
      updateStatus: (id, status) => apiFetch(`/api/delivery/orders/${id}/status`, { method: "PATCH", body: { status } })
    },
    payment: {
      createOrder: orderId => apiFetch("/api/payments/create-order", { method: "POST", body: { orderId } }),
      verify: body => apiFetch("/api/payments/verify", { method: "POST", body }),
      history: () => apiFetch("/api/payments/history")
    },
    reviews: {
      list: restaurantId => apiFetch(`/api/reviews/restaurant/${restaurantId}`),
      create: body => apiFetch("/api/reviews", { method: "POST", body })
    },
    notifications: {
      list: () => apiFetch("/api/notifications"),
      read: id => apiFetch(`/api/notifications/${id}/read`, { method: "PATCH" })
    }
  });

  window.apiFetch = window.apiFetch || apiFetch;
})();
