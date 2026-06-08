const express = require("express");
const cors    = require("cors");
const path    = require("path");
const routes  = require("./routes");

const app  = express();
const PORT = process.env.PORT || 4000;

// ── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── Frontend estático ────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, "../public")));

// ── Health check ─────────────────────────────────────────────────────────────
app.get("/health", (_, res) => res.json({ ok: true, ts: new Date().toISOString() }));

// ── API v1 ───────────────────────────────────────────────────────────────────
app.use("/api/v1", routes);

// ── 404 ──────────────────────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ ok: false, error: "Ruta no encontrada" }));

// ── Error handler ────────────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ ok: false, error: err.message });
});

app.listen(PORT, () => {
  console.log(`🚀  POS API corriendo en http://localhost:${PORT}/api/v1`);
});

module.exports = app;
