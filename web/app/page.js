"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getMe, login } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Sudah login? Arahkan sesuai role dari server.
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    getMe(token)
      .then((me) => router.replace(me.role === "admin" ? "/admin" : "/products"))
      .catch(() => localStorage.removeItem("token"));
  }, [router]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await login(username, password);
      localStorage.setItem("token", data.token);
      // admin ke /admin, user biasa ke halaman produk
      router.push(data.user.role === "admin" ? "/admin" : "/products");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-wrap">
      <form className="card login-card" onSubmit={handleSubmit}>
        <h1>Login</h1>
        <p className="muted">Masuk dengan akun dari database.</p>
        {error && <div className="error">{error}</div>}
        <div className="field">
          <label htmlFor="username">Username</label>
          <input id="username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
