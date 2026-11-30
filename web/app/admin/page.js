"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { checkAdmin, createProduct, deleteProduct, getCategories, getProducts, logout, updateProduct } from "@/lib/api";

const EMPTY = { title: "", price: "", description: "", category: "", image: "", stock: "10" };

function validate(form) {
  const errors = {};
  if (form.title.trim() === "") errors.title = "Nama wajib diisi dan tidak boleh hanya spasi.";
  const price = Number(form.price);
  if (form.price.trim() === "" || Number.isNaN(price) || price <= 0) errors.price = "Harga harus berupa angka lebih dari 0.";
  const stock = Number(form.stock);
  if (form.stock.trim() === "" || !Number.isInteger(stock) || stock < 0) errors.stock = "Stok harus bilangan bulat 0 atau lebih.";
  return errors;
}

export default function AdminPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  // "checking" -> menunggu server memastikan role. Data admin TIDAK ditampilkan sebelum "ok".
  const [access, setAccess] = useState("checking");
  const [admin, setAdmin] = useState(null);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setListError("");
    try {
      setProducts(await getProducts());
    } catch (err) {
      setListError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  function sessionExpired() {
    localStorage.removeItem("token");
    router.replace("/");
  }

  // Verifikasi role ke server SEBELUM menampilkan apa pun
  useEffect(() => {
    const saved = localStorage.getItem("token");
    if (!saved) {
      router.replace("/"); // belum login -> halaman login
      return;
    }
    setToken(saved);
    checkAdmin(saved)
      .then(async (data) => {
        setAdmin(data.user);
        setAccess("ok");
        setCategories(await getCategories().catch(() => []));
        loadProducts();
      })
      .catch((err) => {
        if (err.status === 403) setAccess("denied"); // user biasa
        else sessionExpired(); // 401 / server mati
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, loadProducts]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function resetForm() {
    setForm(EMPTY);
    setErrors({});
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setNotice(null);
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      title: form.title.trim(),
      price: Number(form.price),
      description: form.description.trim(),
      category: form.category.trim(),
      image: form.image.trim(),
      stock: Number(form.stock),
    };

    setSubmitting(true);
    try {
      if (editingId !== null) {
        await updateProduct(token, editingId, payload);
        setNotice({ type: "success", text: "Produk berhasil diperbarui." });
      } else {
        await createProduct(token, payload);
        setNotice({ type: "success", text: "Produk berhasil ditambahkan." });
      }
      resetForm();
      await loadProducts();
      setCategories(await getCategories().catch(() => categories));
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      if (err.status === 403) return setAccess("denied");
      if (err.status === 404) await loadProducts(); // produk sudah dihapus pihak lain
      setNotice({ type: "error", text: `Gagal menyimpan produk: ${err.message}` });
    } finally {
      setSubmitting(false);
    }
  }

  function handleEdit(p) {
    setEditingId(p.id);
    setForm({
      title: p.title || "",
      price: String(p.price),
      description: p.description || "",
      category: p.category || "",
      image: p.image || "",
      stock: String(p.stock ?? 10),
    });
    setErrors({});
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(p) {
    if (!window.confirm(`Hapus produk "${p.title}"?`)) return; // konfirmasi
    setNotice(null);
    try {
      await deleteProduct(token, p.id);
      if (editingId === p.id) resetForm();
      setNotice({ type: "success", text: "Produk berhasil dihapus." });
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      setNotice({ type: "error", text: `Gagal menghapus: ${err.message}` });
    }
    await loadProducts();
  }

  async function handleLogout() {
    try {
      await logout(token);
    } catch {}
    sessionExpired();
  }

  if (access === "checking") return <main className="container"><p className="muted">Memverifikasi akses...</p></main>;

  if (access === "denied") {
    return (
      <main className="container">
        <div className="card denied">
          <h1>403</h1>
          <p>Halaman ini hanya dapat dibuka oleh admin.</p>
          <button onClick={() => router.replace("/products")}>Ke halaman produk</button>
        </div>
      </main>
    );
  }

  const fields = [
    ["title", "Nama produk *", "text"],
    ["price", "Harga (USD) *", "number"],
    ["stock", "Stok", "number"],
    ["category", "Kategori", "text"],
    ["image", "URL gambar", "text"],
  ];

  return (
    <main className="container">
      <div className="topbar">
        <div>
          <h1 style={{ margin: 0 }}>Admin Produk</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>Login sebagai {admin?.username}</p>
        </div>
        <div className="actions">
          <button className="btn-ghost" onClick={() => router.push("/products")}>Lihat Toko</button>
          <button className="btn-ghost" onClick={handleLogout}>Logout</button>
        </div>
      </div>

      <div className="admin-layout">
        <form className="card admin-form" onSubmit={handleSubmit} noValidate>
          <h2>{editingId !== null ? `Edit Produk #${editingId}` : "Tambah Produk"}</h2>
          {notice && <div className={notice.type === "success" ? "success" : "error"}>{notice.text}</div>}

          {fields.map(([name, label, type]) => (
            <div className="field" key={name}>
              <label htmlFor={name}>{label}</label>
              <input id={name} name={name} type={type} step={type === "number" ? "any" : undefined}
                list={name === "category" ? "category-options" : undefined}
                value={form[name]} onChange={handleChange} disabled={submitting} />
              {errors[name] && <span className="field-error">{errors[name]}</span>}
            </div>
          ))}
          <datalist id="category-options">
            {categories.map((c) => <option key={c.id} value={c.name} />)}
          </datalist>

          <div className="field">
            <label htmlFor="description">Deskripsi</label>
            <textarea id="description" name="description" rows={3} value={form.description} onChange={handleChange} disabled={submitting} />
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? "Menyimpan..." : editingId !== null ? "Simpan Perubahan" : "Tambah Produk"}
          </button>
          {editingId !== null && (
            <button type="button" className="btn-secondary" onClick={resetForm} disabled={submitting}>Batal Edit</button>
          )}
        </form>

        <section>
          {listError && <div className="error">{listError}</div>}
          {loading && <p className="muted">Loading products...</p>}
          <ul className="product-list">
            {products.map((p) => (
              <li className="card row" key={p.id}>
                {p.image ? <img src={p.image} alt="" /> : <div className="noimg">No image</div>}
                <div>
                  <strong>{p.title}</strong>
                  <span className="price">${p.price}</span>{" "}
                  <span className="muted">{p.category || "-"} · stok {p.stock}</span>
                </div>
                <div className="row-actions">
                  <button className="btn-ghost" onClick={() => handleEdit(p)}>Edit</button>
                  <button className="btn-danger" onClick={() => handleDelete(p)}>Hapus</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
