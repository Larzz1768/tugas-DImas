// Pemakaian: node scripts/hash-password.js passwordku
// Mencetak hash bcrypt yang ditempel ke kolom users.password di phpMyAdmin.
const bcrypt = require("bcryptjs");
const plain = process.argv[2];
if (!plain) {
  console.log("Pemakaian: node scripts/hash-password.js <password>");
  process.exit(1);
}
console.log(bcrypt.hashSync(plain, 10));
