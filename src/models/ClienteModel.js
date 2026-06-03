const { db, nextId } = require("./BaseModel");

const ClienteModel = {
  getAll({ stat, q } = {}) {
    let sql = "SELECT * FROM Cliente WHERE 1=1";
    const params = [];
    if (stat !== undefined) { sql += " AND Stat = ?"; params.push(stat); }
    if (q) { sql += " AND (Nombre LIKE ? OR Apodo LIKE ?)"; params.push(`%${q}%`, `%${q}%`); }
    sql += " ORDER BY Nombre";
    return db.prepare(sql).all(...params);
  },

  getById(id) {
    return db.prepare("SELECT * FROM Cliente WHERE IdCliente = ?").get(id);
  },

  create(data) {
    const id = data.IdCliente || nextId("Cliente");
    db.prepare(`
      INSERT INTO Cliente (IdCliente, Nombre, Apodo, Ciudad, Domicilio, RFC,
                           Saldo, SaldoCajas, SalCajasR, SalCjChica, Stat)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      data.Nombre       || "",
      data.Apodo        || "",
      data.Ciudad       || "",
      data.Domicilio    || "",
      data.RFC          || "",
      data.Saldo        ?? 0,
      data.SaldoCajas   ?? 0,
      data.SalCajasR    ?? 0,
      data.SalCjChica   ?? 0,
      data.Stat         ?? 1
    );
    return this.getById(id);
  },

  // Upsert: usado por el programa Progress para sincronizar datos maestros
  upsert(data) {
    const existing = this.getById(data.IdCliente);
    if (existing) return this.update(data.IdCliente, data);
    return this.create(data);
  },

  update(id, data) {
    const fields = [];
    const params = [];
    const allowed = ["Nombre","Apodo","Ciudad","Domicilio","RFC","Saldo",
                     "SaldoCajas","SalCajasR","SalCjChica","Stat"];
    for (const k of allowed) {
      if (data[k] !== undefined) { fields.push(`${k} = ?`); params.push(data[k]); }
    }
    if (!fields.length) return this.getById(id);
    params.push(id);
    db.prepare(`UPDATE Cliente SET ${fields.join(", ")} WHERE IdCliente = ?`).run(...params);
    return this.getById(id);
  },

  delete(id) {
    return db.prepare("UPDATE Cliente SET Stat = 0 WHERE IdCliente = ?").run(id);
  }
};

module.exports = ClienteModel;
