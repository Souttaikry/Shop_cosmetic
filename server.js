require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/images", express.static(path.join(__dirname, "images")));

// Wait for the database before any API request
app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    res.status(503).json({ message: "Cannot connect to the database." });
  }
});

// API routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/products", require("./routes/products"));
app.use("/api/sales", require("./routes/sales"));
app.use("/api/reviews", require("./routes/reviews"));
app.use("/api/payment", require("./routes/payment"));
app.use("/api/suppliers", require("./routes/suppliers"));
app.use("/api/purchase-orders", require("./routes/purchaseOrders"));
app.use("/api/customers", require("./routes/customers"));
app.use("/api/invoices", require("./routes/invoices"));

app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(__dirname, "public", "customer.html"));
});

const PORT = process.env.PORT || 5000;

// Start a server only on your own computer
if (require.main === module && !process.env.VERCEL) {
  app.listen(PORT, async () => {
    console.log(`Server running on http://localhost:${PORT}`);
    const open = (await import("open")).default;
    open(`http://localhost:${PORT}/customer.html`);
  });
  connectDB().catch((err) => console.error(err.message));
}

module.exports = app;