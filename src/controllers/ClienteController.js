const ClienteModel = require("../models/ClienteModel");

const ClienteController = {
  list(req, res) {
    try {
      const { stat, q } = req.query;
      const opts = {};
      if (stat !== undefined) opts.stat = Number(stat);
      if (q) opts.q = q;
      res.json({ ok: true, data: ClienteModel.getAll(opts) });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  },

  get(req, res) {
    try {
      const c = ClienteModel.getById(Number(req.params.id));
      if (!c) return res.status(404).json({ ok: false, error: "No encontrado" });
      res.json({ ok: true, data: c });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  },

  create(req, res) {
    try {
      const c = ClienteModel.create(req.body);
      res.status(201).json({ ok: true, data: c });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  // POST /clientes/sync — usado por el programa Progress para sincronización masiva
  sync(req, res) {
    try {
      const items = Array.isArray(req.body) ? req.body : [req.body];
      const results = items.map(item => ClienteModel.upsert(item));
      res.json({ ok: true, synced: results.length, data: results });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  update(req, res) {
    try {
      const c = ClienteModel.update(Number(req.params.id), req.body);
      res.json({ ok: true, data: c });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  delete(req, res) {
    try {
      ClienteModel.delete(Number(req.params.id));
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  }
};

module.exports = ClienteController;
