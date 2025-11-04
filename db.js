const mysql = require("mysql2");

const conn = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "anakama28~!@",
  database: "admin_page",
});

conn.connect((err) => {
  if (err) throw err;
  console.log("Terkoneksi ke database MySQL!");
});

module.exports = conn;
