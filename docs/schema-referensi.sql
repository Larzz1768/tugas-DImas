-- REFERENSI: ketik/jalankan di tab SQL phpMyAdmin (database: fakestore).
-- Urutan penting: users, categories, products, sessions (tabel yang dirujuk FK harus ada dulu).

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user'
);

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  description TEXT NULL,
  image VARCHAR(255) NULL,
  stock INT DEFAULT 10,
  category_id INT,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Data awal. Password di bawah adalah HASH bcrypt dari: admin123 (admin) dan user123 (budi).
INSERT INTO users (username, password, role) VALUES
  ('admin', '$2b$10$Gz48uNLijmCapYgWB1PiiOFR4IYacquOYcd.5mpgL4ujtx11eTKwa', 'admin'),
  ('budi',  '$2b$10$xnF0.TGXpJtfD8l04B9QoOKlp0IoUU.y1cEzLZSeDiojKbB4cf2.O', 'user');

INSERT INTO categories (name) VALUES
  ('electronics'), ('jewelery'), ('men''s clothing'), ('women''s clothing');

INSERT INTO products (title, price, description, image, stock, category_id) VALUES
  ('Kaos Polos', 59.90, 'Kaos katun nyaman', '', 10, 3),
  ('Tas Ransel', 109.95, 'Tas untuk laptop 15 inci', '', 8, 3),
  ('Headphone Nirkabel', 89.50, 'Headphone dengan peredam bising', '', 15, 1),
  ('Kalung Perak', 168.00, 'Kalung perak asli', '', 5, 2),
  ('Jaket Wanita', 56.99, 'Jaket ringan tahan angin', '', 12, 4);
