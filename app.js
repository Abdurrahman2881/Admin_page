const express = require("express");
const app = express();
const bodyParser = require("body-parser");
const db = require("./db");

app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(bodyParser.urlencoded({ extended: false }));

app.get("/", (req, res) => {
  db.query(
    "SELECT produk.*, stock_produk.stok FROM produk JOIN stock_produk ON produk.id = stock_produk.id_produk",
    (err, produk) => {
      if (err) throw err;
      db.query(
        `SELECT pembelian.*, produk.nama 
                  FROM pembelian JOIN produk ON pembelian.id_produk = produk.id 
                  ORDER BY pembelian.id DESC`,
        (err, pembelian) => {
          if (err) throw err;
          res.render("index", { produk, pembelian });
        }
      );
    }
  );
});

app.get("/produk/tambah", (req, res) => {
  res.render("tambah-produk");
});

app.post("/produk/tambah", (req, res) => {
  const { nama, harga, stok } = req.body;

  db.query(
    "INSERT INTO produk (nama, harga) VALUES (?, ?)",
    [nama, harga],
    (err, result) => {
      if (err) throw err;

      const id_produk = result.insertId;

      db.query(
        "INSERT INTO stock_produk (id_produk, stok) VALUES (?, ?)",
        [id_produk, stok],
        (err) => {
          if (err) throw err;
          res.redirect("/");
        }
      );
    }
  );
});

app.post("/beli", (req, res) => {
  const { id_produk, jumlah } = req.body;
  db.query(
    "SELECT harga FROM produk WHERE id = ?",
    [id_produk],
    (err, result) => {
      if (err) throw err;
      const harga = result[0].harga;
      const total = harga * jumlah;

      db.query("UPDATE stock_produk SET stok = stok - ? WHERE id_produk = ?", [
        jumlah,
        id_produk,
      ]);

      db.query(
        "INSERT INTO pembelian (id_produk, jumlah, total_harga) VALUES (?, ?, ?)",
        [id_produk, jumlah, total],
        (err) => {
          if (err) throw err;
          res.redirect("/");
        }
      );
    }
  );
});

app.get("/stok", (req, res) => {
  db.query(
    "SELECT stock_produk.id, produk.nama, stock_produk.stok FROM stock_produk JOIN produk ON stock_produk.id_produk = produk.id",
    (err, stock) => {
      if (err) throw err;
      res.render("update-stok", { stock });
    }
  );
});

app.post("/stok/update/:id", (req, res) => {
  const id = req.params.id;
  const { stok } = req.body;

  db.query(
    "UPDATE stock_produk SET stok = ? WHERE id = ?",
    [stok, id],
    (err) => {
      if (err) throw err;
      res.redirect("/stok");
    }
  );
});

app.get("/cancel/:id", (req, res) => {
  const id = req.params.id;
  // Ambil data dulu
  db.query("SELECT * FROM pembelian WHERE id = ?", [id], (err, rows) => {
    if (err) throw err;
    const pembelian = rows[0];

    // Tambahkan stok kembali
    db.query("UPDATE stock_produk SET stok = stok + ? WHERE id_produk = ?", [
      pembelian.jumlah,
      pembelian.id_produk,
    ]);
    // Update status
    db.query(
      'UPDATE pembelian SET status = "dibatalkan" WHERE id = ?',
      [id],
      (err) => {
        if (err) throw err;
        res.redirect("/");
      }
    );
  });
});

app.get("/delete/:id", (req, res) => {
  const id = req.params.id;

  db.query("SELECT * FROM pembelian WHERE id = ?", [id], (err, rows) => {
    if (err) throw err;
    if (rows.length === 0) return res.redirect("/");

    const pembelian = rows[0];

    db.query(
      "UPDATE stock_produk SET stok = stok + ? WHERE id_produk = ?",
      [pembelian.jumlah, pembelian.id_produk],
      (err) => {
        if (err) throw err;

        db.query("DELETE FROM pembelian WHERE id = ?", [id], (err) => {
          if (err) throw err;
          res.redirect("/");
        });
      }
    );
  });
});

app.listen(3000, () => {
  console.log("Server berjalan di http://localhost:3000");
});
