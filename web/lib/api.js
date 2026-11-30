const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

// Satu fungsi untuk semua request. Token (kalau ada) dikirim lewat header Authorization.
async function request(path, { method = "GET", token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(data.errors) ? `: ${data.errors.join(", ")}` : "";
    const error = new Error((data.message || "Request failed") + detail);
    error.status = res.status; // 401 / 403 / 404 dipakai halaman untuk mengambil keputusan
    throw error;
  }
  return data;
}

export const login = (username, password) =>
  request("/api/login", { method: "POST", body: { username, password } });

export const logout = (token) => request("/api/logout", { method: "POST", token });

// Role dibaca dari database lewat server, bukan dari localStorage.
export const getMe = (token) => request("/api/me", { token });
export const checkAdmin = (token) => request("/api/admin", { token });

export const getProducts = (search = "") =>
  request(`/api/products${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ""}`);

export const getCategories = () => request("/api/categories");

export const createProduct = (token, product) =>
  request("/api/products", { method: "POST", token, body: product });

export const updateProduct = (token, id, product) =>
  request(`/api/products/${id}`, { method: "PUT", token, body: product });

export const deleteProduct = (token, id) =>
  request(`/api/products/${id}`, { method: "DELETE", token });
