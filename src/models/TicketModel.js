/**
 * TicketModel — gestión de pedidos/ventas
 *
 * Stat:    0=Pendiente | 1=Completado | 2=Cancelado
 * StatEnt: 0=No entregado | 1=Entregado
 */
const { db, nextId } = require("./BaseModel");

// ─── helpers ────────────────────────────────────────────────────────────────

function getDetalle(idTicket) {
  return db.prepare(`
    SELECT dt.*,
           COALESCE(a.Nombre, '') AS NomArticulo,
           COALESCE(a.Unidad, '') AS Unidad,
           COALESCE(a.NomTic, '') AS NomTic,
           COALESCE(i.Variedad, '') AS Variedad,
           COALESCE(i.PrecioLista, 0) AS PrecioLista
    FROM DetTicket dt
    LEFT JOIN Articulo   a ON a.IdArticulo = dt.IdArticulo
    LEFT JOIN Inventario i ON i.IdLote     = dt.IdLote
    WHERE dt.IdTicket = ?
    ORDER BY dt.IdDetTicket
  `).all(idTicket);
}

// ─── model ──────────────────────────────────────────────────────────────────

const TicketModel = {

  // ── Consultas ─────────────────────────────────────────────────────────────

  getAll({ stat, fecha, idCliente, limit = 100, offset = 0 } = {}) {
    let sql = `
      SELECT t.*, c.Nombre AS NomCliente, e.Nombre AS NomEmpleado
      FROM Ticket t
      LEFT JOIN Cliente  c ON c.IdCliente = t.IdCliente
      LEFT JOIN Empleado e ON e.IdEmple   = t.IdEmple
      WHERE 1=1
    `;
    const params = [];
    if (stat !== undefined) { sql += " AND t.Stat = ?";       params.push(stat); }
    if (fecha)              { sql += " AND t.Fecha = ?";      params.push(fecha); }
    if (idCliente)          { sql += " AND t.IdCliente = ?";  params.push(idCliente); }
    sql += " ORDER BY t.IdTicket DESC LIMIT ? OFFSET ?";
    params.push(limit, offset);
    return db.prepare(sql).all(...params);
  },

  getById(id) {
    const ticket = db.prepare(`
      SELECT t.*, c.Nombre AS NomCliente, e.Nombre AS NomEmpleado
      FROM Ticket t
      LEFT JOIN Cliente  c ON c.IdCliente = t.IdCliente
      LEFT JOIN Empleado e ON e.IdEmple   = t.IdEmple
      WHERE t.IdTicket = ?
    `).get(id);
    if (!ticket) return null;
    ticket.Detalle = getDetalle(id);
    return ticket;
  },

  getPendientes() {
    const tickets = this.getAll({ stat: 0 });
    return tickets.map(t => {
      t.Detalle = getDetalle(t.IdTicket);
      return t;
    });
  },

  // ── Crear pedido ──────────────────────────────────────────────────────────

  /**
   * Crea un ticket con su detalle en una sola transacción.
   *
   * body = {
   *   IdCliente, IdEmple?, IdCajon?, IdEmpresa?,
   *   items: [{ IdLote, IdArticulo, Cantidad, Precio, BTCJ?, Tara? }]
   * }
   */
  create(body) {
    const insertTicket = db.transaction(() => {
      const id     = nextId("Ticket");
      const folio  = id;  // folio = IdTicket (personalizable después)
      const now    = new Date();
      const fecha  = now.toISOString().slice(0, 10);
      const hora   = now.toTimeString().slice(0, 8);

      // totales
      let total = 0;
      for (const item of body.items) {
        total += (item.Cantidad || 0) * (item.Precio || 0);
      }

      db.prepare(`
        INSERT INTO Ticket
          (IdTicket, folioTicket, IdCliente, IdEmple, IdCajon, IdEmpresa,
           Fecha, Hora, IVA, Total, Stat, StatEnt,
           Efectivo, Pago, Credito, ImpMovInv, MotivoModif, Copia)
        VALUES (?,?,?,?,?,?,?,?,?,?,0,0,0,0,0,0,'',0)
      `).run(id, folio,
             body.IdCliente  || 0,
             body.IdEmple    || 0,
             body.IdCajon    || 0,
             body.IdEmpresa  || 0,
             fecha, hora,
             body.IVA        ?? 0,
             total);

      const insDetalle = db.prepare(`
        INSERT INTO DetTicket (IdTicket, IdArticulo, IdLote, Cantidad, Precio, BTCJ, Tara, Marca)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0)
      `);

      for (const item of body.items) {
        insDetalle.run(id,
          item.IdArticulo, item.IdLote,
          item.Cantidad  ?? 0,
          item.Precio    ?? 0,
          item.BTCJ      ?? 0,
          item.Tara      ?? 0);
      }

      return this.getById(id);
    });

    return insertTicket();
  },

  // ── Actualizar ítem / agregar ítem ────────────────────────────────────────

  addItem(idTicket, item) {
    const ticket = this.getById(idTicket);
    if (!ticket) throw new Error("Ticket no encontrado");
    if (ticket.Stat !== 0) throw new Error("Solo se pueden modificar tickets pendientes");

    db.prepare(`
      INSERT INTO DetTicket (IdTicket, IdArticulo, IdLote, Cantidad, Precio, BTCJ, Tara, Marca)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0)
    `).run(idTicket, item.IdArticulo, item.IdLote,
           item.Cantidad??0, item.Precio??0, item.BTCJ??0, item.Tara??0);

    this._recalcTotal(idTicket);
    return this.getById(idTicket);
  },

  removeItem(idDetTicket) {
    const det = db.prepare("SELECT * FROM DetTicket WHERE IdDetTicket = ?").get(idDetTicket);
    if (!det) throw new Error("Detalle no encontrado");
    db.prepare("DELETE FROM DetTicket WHERE IdDetTicket = ?").run(idDetTicket);
    this._recalcTotal(det.IdTicket);
    return this.getById(det.IdTicket);
  },

  updateItem(idDetTicket, data) {
    const det = db.prepare("SELECT * FROM DetTicket WHERE IdDetTicket = ?").get(idDetTicket);
    if (!det) throw new Error("Detalle no encontrado");
    const fields = [];
    const params = [];
    for (const k of ["Cantidad","Precio","BTCJ","Tara"]) {
      if (data[k] !== undefined) { fields.push(`${k} = ?`); params.push(data[k]); }
    }
    if (fields.length) {
      params.push(idDetTicket);
      db.prepare(`UPDATE DetTicket SET ${fields.join(", ")} WHERE IdDetTicket = ?`).run(...params);
    }
    this._recalcTotal(det.IdTicket);
    return this.getById(det.IdTicket);
  },

  _recalcTotal(idTicket) {
    const row = db.prepare(
      "SELECT COALESCE(SUM(Cantidad * Precio), 0) AS tot FROM DetTicket WHERE IdTicket = ?"
    ).get(idTicket);
    db.prepare("UPDATE Ticket SET Total = ? WHERE IdTicket = ?").run(row.tot, idTicket);
  },

  // ── Cambio de estatus ─────────────────────────────────────────────────────

  /**
   * Marcar como completado (llamado desde el programa Progress cuando se paga).
   * Opcionalmente recibe Efectivo, Pago, Credito.
   */
  completar(idTicket, pago = {}) {
    const upd = db.prepare(`
      UPDATE Ticket
      SET Stat = 1, Efectivo = ?, Pago = ?, Credito = ?
      WHERE IdTicket = ? AND Stat = 0
    `);
    const info = upd.run(pago.Efectivo??0, pago.Pago??0, pago.Credito??0, idTicket);
    if (!info.changes) throw new Error("Ticket no modificable (ya completado o cancelado)");
    return this.getById(idTicket);
  },

  cancelar(idTicket, motivo = "") {
    const info = db.prepare(`
      UPDATE Ticket SET Stat = 2, MotivoModif = ? WHERE IdTicket = ? AND Stat = 0
    `).run(motivo, idTicket);
    if (!info.changes) throw new Error("Ticket no modificable");
    return this.getById(idTicket);
  },

  marcarEntregado(idTicket) {
    db.prepare("UPDATE Ticket SET StatEnt = 1 WHERE IdTicket = ?").run(idTicket);
    return this.getById(idTicket);
  }
};

module.exports = TicketModel;
