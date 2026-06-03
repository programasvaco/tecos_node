const ArticuloModel = require("../models/ArticuloModel");

const ArticuloController = {
  // ── Artículos ─────────────────────────────────────────────────────────────

  list(req, res) {
    try {
      const { stat, q } = req.query;
      const opts = {};
      if (stat !== undefined) opts.stat = Number(stat);
      if (q) opts.q = q;
      res.json({ ok: true, data: ArticuloModel.getAll(opts) });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  },

  get(req, res) {
    try {
      const a = ArticuloModel.getWithInventario(Number(req.params.id));
      if (!a) return res.status(404).json({ ok: false, error: "No encontrado" });
      res.json({ ok: true, data: a });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  },

  // Catálogo completo con inventario para el frontend de captura de pedido
  catalogo(req, res) {
    try {
      res.json({ ok: true, data: ArticuloModel.getCatalogo() });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  },

  create(req, res) {
    try {
      const a = ArticuloModel.createArticulo(req.body);
      res.status(201).json({ ok: true, data: a });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  // POST /articulos/sync — sincronización desde Progress
  sync(req, res) {
    try {
      const items = Array.isArray(req.body) ? req.body : [req.body];
      const results = items.map(item => ArticuloModel.upsertArticulo(item));
      res.json({ ok: true, synced: results.length, data: results });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  update(req, res) {
    try {
      const a = ArticuloModel.updateArticulo(Number(req.params.id), req.body);
      res.json({ ok: true, data: a });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  // ── Inventario / Lotes ───────────────────────────────────────────────────

  listLotes(req, res) {
    try {
      const lotes = ArticuloModel.getLotesByArticulo(Number(req.params.id));
      res.json({ ok: true, data: lotes });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  },

  createLote(req, res) {
    try {
      const lote = ArticuloModel.createLote({ ...req.body, IdArticulo: Number(req.params.id) });
      res.status(201).json({ ok: true, data: lote });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  // POST /inventario/sync — sincronización de lotes desde Progress
  syncInventario(req, res) {
    try {
      const items = Array.isArray(req.body) ? req.body : [req.body];
      const results = items.map(item => ArticuloModel.upsertLote(item));
      res.json({ ok: true, synced: results.length, data: results });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  updateLote(req, res) {
    try {
      const lote = ArticuloModel.updateLote(Number(req.params.idLote), req.body);
      res.json({ ok: true, data: lote });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  }
};

module.exports = ArticuloController;
