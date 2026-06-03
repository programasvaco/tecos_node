const { db, nextId } = require("./BaseModel");

const EmpleadoModel = {
  getAll({ stat } = {}) {
    let sql = "SELECT * FROM Empleado WHERE 1=1";
    const params = [];
    if (stat !== undefined) { sql += " AND Stat = ?"; params.push(stat); }
    return db.prepare(sql + " ORDER BY Nombre").all(...params);
  },

  getById(id) {
    return db.prepare("SELECT * FROM Empleado WHERE IdEmple = ?").get(id);
  },

  create(data) {
    const id = data.IdEmple || nextId("Empleado");
    db.prepare("INSERT INTO Empleado (IdEmple, Nombre, Stat) VALUES (?,?,?)")
      .run(id, data.Nombre||"", data.Stat??1);
    return this.getById(id);
  },

  upsert(data) {
    const ex = this.getById(data.IdEmple);
    if (ex) {
      db.prepare("UPDATE Empleado SET Nombre=?, Stat=? WHERE IdEmple=?")
        .run(data.Nombre||ex.Nombre, data.Stat??ex.Stat, data.IdEmple);
      return this.getById(data.IdEmple);
    }
    return this.create(data);
  }
};

module.exports = EmpleadoModel;
