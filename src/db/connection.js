const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const DB_DIR = path.join(__dirname, "../../data");
const DB_PATH = path.join(DB_DIR, "pos.db");

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Registros centinela: Progress usa 0 como "sin asignar" en claves foráneas
db.prepare("INSERT OR IGNORE INTO Cliente  (IdCliente, Nombre, Stat) VALUES (0, 'MOSTRADOR',   1)").run();
db.prepare("INSERT OR IGNORE INTO Empleado (IdEmple,   Nombre, Stat) VALUES (0, 'SIN ASIGNAR', 0)").run();

module.exports = db;
