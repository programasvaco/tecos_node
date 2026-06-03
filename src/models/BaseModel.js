/**
 * BaseModel — helpers compartidos para todos los modelos
 */
const db = require("../db/connection");

/**
 * Obtiene y avanza el siguiente ID para un documento dado.
 * Equivale al mecanismo "siguientes" de Progress.
 */
function nextId(documento) {
  const row = db.prepare("SELECT Siguiente FROM Siguientes WHERE Documento = ?").get(documento);
  if (!row) throw new Error(`Secuencia no encontrada: ${documento}`);
  const id = row.Siguiente;
  db.prepare("UPDATE Siguientes SET Siguiente = Siguiente + 1 WHERE Documento = ?").run(documento);
  return id;
}

module.exports = { db, nextId };
