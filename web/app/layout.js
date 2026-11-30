import "./globals.css";

export const metadata = {
 title: "FakeStore - Tugas 3",
  description: "Login dan daftar produk berbasis database MySQL",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
