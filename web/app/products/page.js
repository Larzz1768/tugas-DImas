"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getMe, getProducts, logout } from "@/lib/api";

export default function ProductsPage() {
  const router = useRouter();
  const [me, setMe] = useState(null); // { id, username, role } dari database
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // 1) Cek login + ambil role dari server
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/");
      return;
    }
    getMe(token)
      .then(setMe)
      .catch(() => {
        localStorage.removeItem("token");
        router.replace("/");
      });
  }, [router]);

  // 2) Ambil produk dari database. Pencarian dikerjakan server (LIKE), jeda 300 ms saat mengetik.
  useEffect(() => {
    if (!me) return;
    setLoading(true);
    setError("");
    const timer = setTimeout(async () => {
      try {
        setProducts(await getProducts(search));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [me, search]);

  async function handleLogout() {
    try {
      await logout(localStorage.getItem("token"));
    } catch {}
    localStorage.removeItem("token");
    router.replace("/");
  }

  if (!me) return <main className="container"><p className="muted">Memuat...</p></main>;

  return (
    <main className="container">
      <div className="topbar">
        <div>
          <h1 style={{ margin: 0 }}>Products</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>Login sebagai {me.username}</p>
        </div>
        <div className="actions">
          {me.role === "admin" && (
            <button className="btn-ghost" onClick={() => router.push("/admin")}>Admin</button>
          )}
          <button className="btn-ghost" onClick={handleLogout}>Logout</button>
        </div>
      </div>

      <div className="field">
        <input type="search" placeholder="Cari produk berdasarkan nama..." value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari produk" />
      </div>

      {error && <div className="error">{error}</div>}
      {loading && <p className="muted">Loading products...</p>}
      {!loading && !error && products.length === 0 && <p className="muted">Produk tidak ditemukan</p>}

      <div className="grid">
        {products.map((product) => (
          <article className="card product" key={product.id}>
            {product.image ? <img src={product.image} alt={product.title} /> : <div className="noimg big">No image</div>}
            <h3>{product.title}</h3>
            <p className="price">${product.price}</p>
            <p className="muted">{product.category || "-"} · stok {product.stock}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
