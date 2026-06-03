const EmpleadoModel = require("../models/EmpleadoModel");

const EmpleadoController = {
  list(req, res) {
    try {
      const { stat } = req.query;
      const opts = stat !== undefined ? { stat: Number(stat) } : {};
      res.json({ ok: true, data: EmpleadoModel.getAll(opts) });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  },

  get(req, res) {
    try {
      const e = EmpleadoModel.getById(Number(req.params.id));
      if (!e) return res.status(404).json({ ok: false, error: "No encontrado" });
      res.json({ ok: true, data: e });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  },

  create(req, res) {
    try {
      res.status(201).json({ ok: true, data: EmpleadoModel.create(req.body) });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  sync(req, res) {
    try {
      const items = Array.isArray(req.body) ? req.body : [req.body];
      const results = items.map(item => EmpleadoModel.upsert(item));
      res.json({ ok: true, synced: results.length, data: results });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  }
};

module.exports = EmpleadoController;
