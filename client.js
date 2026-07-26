const BASE = "/api";

function getToken() {
  return localStorage.getItem("mb_token");
}

export function setToken(token) {
  if (token) localStorage.setItem("mb_token", token);
  else localStorage.removeItem("mb_token");
}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = data?.error?.message || "Request failed";
    const error = new Error(message);
    error.code = data?.error?.code;
    error.status = res.status;
    throw error;
  }
  return data;
}

export const api = {
  register: (payload) => request("/auth/register", { method: "POST", body: payload, auth: false }),
  login: (payload) => request("/auth/login", { method: "POST", body: payload, auth: false }),
  me: () => request("/auth/me"),

  myBeneficiary: () => request("/beneficiaries/me"),
  registerBeneficiary: (payload) => request("/beneficiaries", { method: "POST", body: payload }),
  listBeneficiaries: (query = "") => request(`/beneficiaries${query}`),
  verifyBeneficiary: (id, status) => request(`/beneficiaries/${id}/kyc/verify`, { method: "PUT", body: { status } }),

  createVendor: (payload) => request("/vendors", { method: "POST", body: payload }),

  listProducts: (query = "") => request(`/products${query}`, { auth: false }),
  myProducts: () => request("/products/mine"),
  createProduct: (payload) => request("/products", { method: "POST", body: payload }),
  approveProduct: (id, status) => request(`/products/${id}/approve`, { method: "PUT", body: { status } }),
  categories: () => request("/products/categories/all", { auth: false }),

  placeOrder: (items) => request("/orders", { method: "POST", body: { items } }),
  myOrders: () => request("/orders/mine"),
  sellerOrders: () => request("/orders/seller"),
  updateOrderStatus: (id, status) => request(`/orders/${id}/status`, { method: "PUT", body: { status } }),

  overview: () => request("/analytics/overview"),
};
