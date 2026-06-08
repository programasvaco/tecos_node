const TicketModel = require("../models/TicketModel");

const TicketController = {

  list(req, res) {
    try {
      const { stat, fecha, idCliente, limit, offset } = req.query;
      const opts = {};
      if (stat       !== undefined) opts.stat       = Number(stat);
      if (fecha)                    opts.fecha       = fecha;
      if (idCliente)                opts.idCliente   = Number(idCliente);
      if (limit)                    opts.limit       = Number(limit);
      if (offset)                   opts.offset      = Number(offset);
      res.json({ ok: true, data: TicketModel.getAll(opts) });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  },

  pendientes(req, res) {
    try {
      res.json({ ok: true, data: TicketModel.getPendientes() });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  },

  get(req, res) {
    try {
      const t = TicketModel.getById(Number(req.params.id));
      if (!t) return res.status(404).json({ ok: false, error: "Ticket no encontrado" });
      res.json({ ok: true, data: t });
    } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
  },

  create(req, res) {
    try {
      if (!req.body.items || !req.body.items.length) {
        return res.status(400).json({ ok: false, error: "El ticket requiere al menos un ítem" });
      }
      const t = TicketModel.create(req.body);
      res.status(201).json({ ok: true, data: t });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  addItem(req, res) {
    try {
      const t = TicketModel.addItem(Number(req.params.id), req.body);
      res.json({ ok: true, data: t });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  removeItem(req, res) {
    try {
      const t = TicketModel.removeItem(Number(req.params.idDet));
      res.json({ ok: true, data: t });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  updateItem(req, res) {
    try {
      const t = TicketModel.updateItem(Number(req.params.idDet), req.body);
      res.json({ ok: true, data: t });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  // PATCH /tickets/:id/completar — llamado desde Progress cuando se paga
  completar(req, res) {
    try {
      const t = TicketModel.completar(Number(req.params.id), req.body);
      res.json({ ok: true, data: t });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  // PATCH /tickets/:id/cancelar
  cancelar(req, res) {
    try {
      const t = TicketModel.cancelar(Number(req.params.id), req.body.motivo);
      res.json({ ok: true, data: t });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  },

  // PATCH /tickets/:id/entregar
  entregar(req, res) {
    try {
      const t = TicketModel.marcarEntregado(Number(req.params.id));
      res.json({ ok: true, data: t });
    } catch (e) { res.status(400).json({ ok: false, error: e.message }); }
  }
};

module.exports = TicketController;
