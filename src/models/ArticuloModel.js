const { db, nextId } = require("./BaseModel");

const ArticuloModel = {
  // ─── Artículo ───────────────────────────────────────────────────────────

  getAll({ stat, q } = {}) {
    let sql = "SELECT * FROM Articulo WHERE 1=1";
    const params = [];
    if (stat !== undefined) { sql += " AND Stat = ?"; params.push(stat); }
    if (q) { sql += " AND Nombre LIKE ?"; params.push(`%${q}%`); }
    sql += " ORDER BY orden, Nombre";
    return db.prepare(sql).all(...params);
  },

  getById(id) {
    return db.prepare("SELECT * FROM Articulo WHERE IdArticulo = ?").get(id);
  },

  // Artículo con sus lotes de inventario (para el punto de venta)
  getWithInventario(id) {
    const art = this.getById(id);
    if (!art) return null;
    art.Inventario = db.prepare(
      "SELECT * FROM Inventario WHERE IdArticulo = ? AND Stat = 1 ORDER BY Variedad"
    ).all(id);
    return art;
  },

  // Catálogo completo con inventario (útil en la pantalla de captura de pedido)
  getCatalogo() {
    const arts = db.prepare(
      "SELECT * FROM Articulo WHERE Stat = 1 ORDER BY orden, Nombre"
    ).all();
    const lotes = db.prepare(
      "SELECT * FROM Inventario WHERE Stat = 1 ORDER BY IdArticulo, Variedad"
    ).all();
    const loteMap = {};
    for (const l of lotes) {
      (loteMap[l.IdArticulo] = loteMap[l.IdArticulo] || []).push(l);
    }
    return arts.map(a => ({ ...a, Inventario: loteMap[a.IdArticulo] || [] }));
  },

  createArticulo(data) {
    const id = data.IdArticulo || nextId("Articulo");
    db.prepare(`
      INSERT INTO Articulo (IdArticulo, Nombre, Unidad, NomTic, Imagen, orden, Stat)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, data.Nombre||"", data.Unidad||"", data.NomTic||"",
           data.Imagen||"", data.orden??0, data.Stat??1);
    return this.getById(id);
  },

  upsertArticulo(data) {
    const existing = this.getById(data.IdArticulo);
    if (existing) return this.updateArticulo(data.IdArticulo, data);
    return this.createArticulo(data);
  },

  updateArticulo(id, data) {
    const fields = [];
    const params = [];
    for (const k of ["Nombre","Unidad","NomTic","Imagen","orden","Stat"]) {
      if (data[k] !== undefined) { fields.push(`${k} = ?`); params.push(data[k]); }
    }
    if (!fields.length) return this.getById(id);
    params.push(id);
    db.prepare(`UPDATE Articulo SET ${fields.join(", ")} WHERE IdArticulo = ?`).run(...params);
    return this.getById(id);
  },

  // ─── Inventario / Lote ──────────────────────────────────────────────────

  getLotesByArticulo(idArticulo) {
    return db.prepare(
      "SELECT * FROM Inventario WHERE IdArticulo = ? AND Stat = 1 ORDER BY Variedad"
    ).all(idArticulo);
  },

  getLoteById(idLote) {
    return db.prepare("SELECT * FROM Inventario WHERE IdLote = ?").get(idLote);
  },

  createLote(data) {
    const id = data.IdLote || nextId("Inventario");
    db.prepare(`
      INSERT INTO Inventario
        (IdLote, IdArticulo, Variedad, PrecioLista, PrecioMin, Costo, Existencia, ExstBtCj, Stat)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, data.IdArticulo, data.Variedad||"",
           data.PrecioLista??0, data.PrecioMin??0, data.Costo??0,
           data.Existencia??0, data.ExstBtCj??0, data.Stat??1);
    return this.getLoteById(id);
  },

  upsertLote(data) {
    const existing = this.getLoteById(data.IdLote);
    if (existing) return this.updateLote(data.IdLote, data);
    return this.createLote(data);
  },

  updateLote(idLote, data) {
    const fields = [];
    const params = [];
    for (const k of ["Variedad","PrecioLista","PrecioMin","Costo","Existencia","ExstBtCj","Stat"]) {
      if (data[k] !== undefined) { fields.push(`${k} = ?`); params.push(data[k]); }
    }
    if (!fields.length) return this.getLoteById(idLote);
    params.push(idLote);
    db.prepare(`UPDATE Inventario SET ${fields.join(", ")} WHERE IdLote = ?`).run(...params);
    return this.getLoteById(idLote);
  }
};

module.exports = ArticuloModel;
