const ArticuloModel = require("../models/ArticuloModel");

const ArticuloController = {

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

  sync(req, res) {
    try {
      const items = Array.isArray(req.body) ? req.body : [req.body];
      const results = [];
      const errors  = [];
      for (const item of items) {
        try {
          results.push(ArticuloModel.upsertArticulo(item));
        } catch (e) {
          errors.push({ id: item.IdArticulo, error: e.message });
        }
      }
      res.json({ ok: true, synced: results.length, errors, data: results });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  update(req, res) {
    try {
      const a = ArticuloModel.updateArticulo(Number(req.params.id), req.body);
      res.json({ ok: true, data: a });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  listLotes(req, res) {
    try {
      res.json({ ok: true, data: ArticuloModel.getLotesByArticulo(Number(req.params.id)) });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  },

  createLote(req, res) {
    try {
      const lote = ArticuloModel.createLote({ ...req.body, IdArticulo: Number(req.params.id) });
      res.status(201).json({ ok: true, data: lote });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  // Sync masivo de lotes — tolerante a errores individuales
  syncInventario(req, res) {
    try {
      const items = Array.isArray(req.body) ? req.body : [req.body];
      const results = [];
      const errors  = [];
      for (const item of items) {
        try {
          results.push(ArticuloModel.upsertLote(item));
        } catch (e) {
          errors.push({ idLote: item.IdLote, idArticulo: item.IdArticulo, error: e.message });
        }
      }
      res.json({ ok: true, synced: results.length, errors, data: results });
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
