# FakeStore (Tugas 3) - contoh referensi

Express + MySQL (mysql2) di `server/`, Next.js di `web/`. Semua data (user, role, token, produk, kategori, stok) dari database `fakestore`. Tidak ada pemanggilan fakestoreapi.com.

## Menjalankan

1. Nyalakan **Apache dan MySQL** di XAMPP/Laragon, buka phpMyAdmin, buat database `fakestore`.
2. Buat 4 tabel dan isi data awal dengan perintah di `docs/schema-referensi.sql` (tab SQL).
3. Di folder `server`, salin `.env.example` menjadi `.env`, isi nilainya (XAMPP biasanya `127.0.0.1`, `3306`, `root`, password kosong, `fakestore`, `4000`).
4. Terminal 1: `cd server`, `npm install`, `npm run dev`
5. Terminal 2: `cd web`, `npm install`, `npm run dev`
6. Buka http://localhost:3000. Akun contoh: `admin` / `admin123` (admin), `budi` / `user123` (user).

## Peta soal ke kode

| Poin soal | Letaknya |
|---|---|
| 1 Database dan tabel | `docs/schema-referensi.sql` |
| 2 Koneksi pool, `.env` | `server/db.js`, `server/.env.example`, `.gitignore` |
| 3 Login dari database + sessions | `POST /api/login` di `server/src/index.js` |
| 4 dan 5 Produk, edit, hapus | route `/api/products` di `server/src/index.js`, `web/app/admin/page.js` |
| 6 Pencarian `LIKE` | `GET /api/products?search=` dan `web/app/products/page.js` |
| 7 Prepared statement | semua `pool.query(..., [params])` memakai `?` |
| Middleware 401/403 | `auth` dan `requireAdmin` |
| Halaman `/admin` | `GET /api/admin`, `web/app/admin/page.js` |
| 8 Postman | `postman/tugas-3.postman_collection.json` |

## Catatan keamanan
- `.env` tidak ikut di-push (ada di `.gitignore`). Yang di-push hanya `.env.example`.
- Password disimpan sebagai hash bcrypt dan tidak pernah dikirim di response.
- Role selalu dibaca dari tabel `users`, bukan dari front-end atau body request.
