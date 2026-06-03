/**
 * init.js — Inicializa la base de datos SQLite
 * Refleja fielmente el esquema Progress (.df) del sistema POS
 */

const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const DB_DIR = path.join(__dirname, "../../data");
const DB_PATH = path.join(DB_DIR, "pos.db");

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

const db = new Database(DB_PATH);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ─── DDL ────────────────────────────────────────────────────────────────────

db.exec(`
-- ═══════════════════════════════════════════════════════
-- ÁREA: CONFIG
-- ═══════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS Empresa (
  IdEmpresa   INTEGER PRIMARY KEY,
  Nombre      TEXT    NOT NULL DEFAULT '',
  RazonSoc    TEXT    NOT NULL DEFAULT '',
  Domicilio   TEXT    NOT NULL DEFAULT '',
  Ciudad      TEXT    NOT NULL DEFAULT '',
  CP          TEXT    NOT NULL DEFAULT '',
  RFC         TEXT    NOT NULL DEFAULT '',
  Telefono    TEXT    NOT NULL DEFAULT '',
  Stat        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Usuarios (
  IdUsuario   INTEGER PRIMARY KEY,
  Nombre      TEXT    NOT NULL DEFAULT '',
  Passwd      TEXT    NOT NULL DEFAULT '',
  Stat        INTEGER NOT NULL DEFAULT 0,
  Nivel       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Funcion (
  IdFuncion   INTEGER PRIMARY KEY,
  Descripcion TEXT    NOT NULL DEFAULT ''
);

-- Tabla de secuencias (equivale a "siguientes" en Progress)
CREATE TABLE IF NOT EXISTS Siguientes (
  Documento   TEXT    PRIMARY KEY,
  Siguiente   INTEGER NOT NULL DEFAULT 1
);

-- ═══════════════════════════════════════════════════════
-- ÁREA: COBRANZA
-- ═══════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS Cliente (
  IdCliente   INTEGER PRIMARY KEY,
  Nombre      TEXT    NOT NULL DEFAULT '',
  Apodo       TEXT    NOT NULL DEFAULT '',
  Ciudad      TEXT    NOT NULL DEFAULT '',
  Domicilio   TEXT    NOT NULL DEFAULT '',
  RFC         TEXT    NOT NULL DEFAULT '',
  Saldo       REAL    NOT NULL DEFAULT 0,
  SaldoCajas  INTEGER NOT NULL DEFAULT 0,
  SalCajasR   REAL    NOT NULL DEFAULT 0,
  SalCjChica  REAL    NOT NULL DEFAULT 0,
  Stat        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Cxc (
  IdCxc       INTEGER PRIMARY KEY,
  IdCliente   INTEGER NOT NULL DEFAULT 0 REFERENCES Cliente(IdCliente),
  IdTicket    INTEGER NOT NULL DEFAULT 0,
  Fecha       TEXT,
  FechaVen    TEXT,
  Referencia  TEXT    NOT NULL DEFAULT '',
  Saldo       REAL    NOT NULL DEFAULT 0,
  Stat        INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS IdxCxcCte ON Cxc(IdCliente);
CREATE INDEX IF NOT EXISTS IdxCxcFc  ON Cxc(Fecha);
CREATE INDEX IF NOT EXISTS IdxCxcTic ON Cxc(IdTicket);

CREATE TABLE IF NOT EXISTS DetCxc (
  IdDetCxc    INTEGER PRIMARY KEY AUTOINCREMENT,
  IdCxc       INTEGER NOT NULL REFERENCES Cxc(IdCxc),
  Fecha       TEXT,
  Concepto    TEXT    NOT NULL DEFAULT '',
  Referencia  TEXT    NOT NULL DEFAULT '',
  Importe     REAL    NOT NULL DEFAULT 0,
  Tipo        INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS IdxDetCxc ON DetCxc(IdCxc);

-- ═══════════════════════════════════════════════════════
-- ÁREA: ALMACEN
-- ═══════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS Articulo (
  IdArticulo  INTEGER PRIMARY KEY,
  Nombre      TEXT    NOT NULL DEFAULT '',
  Unidad      TEXT    NOT NULL DEFAULT '',
  NomTic      TEXT    NOT NULL DEFAULT '',
  Imagen      TEXT    NOT NULL DEFAULT '',
  orden       INTEGER NOT NULL DEFAULT 0,
  Stat        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Inventario (
  IdLote      INTEGER PRIMARY KEY,
  IdArticulo  INTEGER NOT NULL DEFAULT 0 REFERENCES Articulo(IdArticulo),
  Variedad    TEXT    NOT NULL DEFAULT '',
  PrecioLista REAL    NOT NULL DEFAULT 0,
  PrecioMin   REAL    NOT NULL DEFAULT 0,
  Costo       REAL    NOT NULL DEFAULT 0,
  Existencia  REAL    NOT NULL DEFAULT 0,
  ExstBtCj    REAL    NOT NULL DEFAULT 0,
  Stat        INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS IdxInveArt ON Inventario(IdArticulo);

CREATE TABLE IF NOT EXISTS Empleado (
  IdEmple     INTEGER PRIMARY KEY,
  Nombre      TEXT    NOT NULL DEFAULT '',
  Stat        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Movimiento (
  IdMovimiento INTEGER PRIMARY KEY,
  Descripcion  TEXT   NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS Kardex (
  IdKardex      INTEGER PRIMARY KEY,
  IdLote        INTEGER NOT NULL DEFAULT 0 REFERENCES Inventario(IdLote),
  IdMovimiento  INTEGER NOT NULL DEFAULT 0 REFERENCES Movimiento(IdMovimiento),
  Fecha         TEXT,
  Referencia    TEXT    NOT NULL DEFAULT '',
  CliPro        INTEGER NOT NULL DEFAULT 0,
  Cantidad      REAL    NOT NULL DEFAULT 0,
  CantBtCj      REAL    NOT NULL DEFAULT 0,
  Costo         REAL    NOT NULL DEFAULT 0,
  Precio        REAL    NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS IdxKarFc   ON Kardex(Fecha);
CREATE INDEX IF NOT EXISTS IdxKarLote ON Kardex(IdLote);
CREATE INDEX IF NOT EXISTS IdxKarMov  ON Kardex(IdMovimiento);

CREATE TABLE IF NOT EXISTS Plasticos (
  IdPla       INTEGER PRIMARY KEY,
  IdCliente   INTEGER NOT NULL DEFAULT 0 REFERENCES Cliente(IdCliente),
  IdTicket    INTEGER NOT NULL DEFAULT 0,
  Fecha       TEXT,
  Cantidad    INTEGER NOT NULL DEFAULT 0,
  TipoMov     INTEGER NOT NULL DEFAULT 0,
  Importe     INTEGER NOT NULL DEFAULT 0,
  NumCaja     INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS IdxPlaCte ON Plasticos(IdCliente);
CREATE INDEX IF NOT EXISTS IdxPlaFc  ON Plasticos(Fecha);
CREATE INDEX IF NOT EXISTS IdxPlaTic ON Plasticos(IdTicket);

CREATE TABLE IF NOT EXISTS Importes (
  Idimporte   INTEGER PRIMARY KEY,
  IdCliente   INTEGER NOT NULL DEFAULT 0 REFERENCES Cliente(IdCliente),
  IdTicket    INTEGER NOT NULL DEFAULT 0,
  Fecha       TEXT,
  Cantidad    INTEGER NOT NULL DEFAULT 0,
  Importe     REAL    NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS IdxImpCte ON Importes(IdCliente);

-- ═══════════════════════════════════════════════════════
-- ÁREA: COMPRAS
-- ═══════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS Entrada (
  IdEntrada     INTEGER PRIMARY KEY,
  IdProveedor   INTEGER NOT NULL DEFAULT 0,
  Proveedor     TEXT    NOT NULL DEFAULT '',
  Fecha         TEXT,
  FechaEnt      TEXT,
  Referencia    TEXT    NOT NULL DEFAULT '',
  LugarCompra   TEXT    NOT NULL DEFAULT '',
  TipoProd      TEXT    NOT NULL DEFAULT '',
  Calificacion  TEXT    NOT NULL DEFAULT '',
  IVA           REAL    NOT NULL DEFAULT 0,
  Total         REAL    NOT NULL DEFAULT 0,
  CostoKg       REAL    NOT NULL DEFAULT 0,
  TaraBsc       REAL    NOT NULL DEFAULT 0,
  Stat          INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS IdxEntFc  ON Entrada(Fecha);
CREATE INDEX IF NOT EXISTS IxEntPrv  ON Entrada(IdProveedor);

CREATE TABLE IF NOT EXISTS DetEntrada (
  IdDetEntrada INTEGER PRIMARY KEY AUTOINCREMENT,
  IdEntrada    INTEGER NOT NULL REFERENCES Entrada(IdEntrada),
  IdArticulo   INTEGER NOT NULL DEFAULT 0 REFERENCES Articulo(IdArticulo),
  Variedad     TEXT    NOT NULL DEFAULT '',
  Cantidad     REAL    NOT NULL DEFAULT 0,
  CantBtCj     REAL    NOT NULL DEFAULT 0,
  Costo        REAL    NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS IdxDetEnt ON DetEntrada(IdEntrada);

-- ═══════════════════════════════════════════════════════
-- ÁREA: VENTAS
-- ═══════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS Cajon (
  IdCajon       INTEGER PRIMARY KEY,
  Detalles      TEXT    NOT NULL DEFAULT '',
  IdEmpresa     INTEGER NOT NULL DEFAULT 0,
  Saldo         REAL    NOT NULL DEFAULT 0,
  ImporteCorte  REAL    NOT NULL DEFAULT 0,
  BndLimCorte   INTEGER NOT NULL DEFAULT 0,
  Stat          INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Corte (
  IdCorte     INTEGER PRIMARY KEY,
  IdCajon     INTEGER NOT NULL DEFAULT 0 REFERENCES Cajon(IdCajon),
  FechaCorte  TEXT,
  Saldo       REAL    NOT NULL DEFAULT 0,
  Stat        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Caja (
  IdCaja      INTEGER PRIMARY KEY,
  IdCajon     INTEGER NOT NULL DEFAULT 0 REFERENCES Cajon(IdCajon),
  IdCorte     INTEGER NOT NULL DEFAULT 0,
  Fecha       TEXT,
  Hora        TEXT    NOT NULL DEFAULT '',
  Tipo        INTEGER NOT NULL DEFAULT 0,
  Referencia  TEXT    NOT NULL DEFAULT '',
  Cantidad    REAL    NOT NULL DEFAULT 0,
  Stat        INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS IdxCjCajon ON Caja(IdCajon);
CREATE INDEX IF NOT EXISTS IdxCjCorte ON Caja(IdCorte);
CREATE INDEX IF NOT EXISTS IdxCjFc    ON Caja(Fecha);

-- ─── TICKET (cabecera del pedido / venta) ───────────────────────────────────
CREATE TABLE IF NOT EXISTS Ticket (
  IdTicket      INTEGER PRIMARY KEY,
  folioTicket   INTEGER NOT NULL DEFAULT 0,
  IdCliente     INTEGER NOT NULL DEFAULT 0 REFERENCES Cliente(IdCliente),
  IdEmple       INTEGER NOT NULL DEFAULT 0 REFERENCES Empleado(IdEmple),
  IdCajon       INTEGER NOT NULL DEFAULT 0,
  IdEmpresa     INTEGER NOT NULL DEFAULT 0,
  Fecha         TEXT,
  Hora          TEXT    NOT NULL DEFAULT '',
  IVA           REAL    NOT NULL DEFAULT 0,
  Total         REAL    NOT NULL DEFAULT 0,
  Efectivo      REAL    NOT NULL DEFAULT 0,
  Pago          REAL    NOT NULL DEFAULT 0,
  Credito       INTEGER NOT NULL DEFAULT 0,
  ImpMovInv     INTEGER NOT NULL DEFAULT 0,
  MotivoModif   TEXT    NOT NULL DEFAULT '',
  -- Stat: 0=Pendiente, 1=Completado, 2=Cancelado
  Stat          INTEGER NOT NULL DEFAULT 0,
  Copia         INTEGER NOT NULL DEFAULT 0,
  -- StatEnt: 0=No entregado, 1=Entregado
  StatEnt       INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS IdxTicCte ON Ticket(IdCliente);
CREATE INDEX IF NOT EXISTS IdxTicFc  ON Ticket(Fecha);
CREATE INDEX IF NOT EXISTS IdxTicStat ON Ticket(Stat);

-- ─── DETALLE DE TICKET ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS DetTicket (
  IdDetTicket INTEGER PRIMARY KEY AUTOINCREMENT,
  IdTicket    INTEGER NOT NULL REFERENCES Ticket(IdTicket),
  IdArticulo  INTEGER NOT NULL DEFAULT 0 REFERENCES Articulo(IdArticulo),
  IdLote      INTEGER NOT NULL DEFAULT 0 REFERENCES Inventario(IdLote),
  Cantidad    REAL    NOT NULL DEFAULT 0,
  Precio      REAL    NOT NULL DEFAULT 0,
  BTCJ        REAL    NOT NULL DEFAULT 0,
  Tara        REAL    NOT NULL DEFAULT 0,
  Marca       INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS IdxDTicTic  ON DetTicket(IdTicket);
CREATE INDEX IF NOT EXISTS IdDticArt   ON DetTicket(IdArticulo);
CREATE INDEX IF NOT EXISTS IdxDTicInve ON DetTicket(IdLote);

-- ═══════════════════════════════════════════════════════
-- DATOS INICIALES
-- ═══════════════════════════════════════════════════════

INSERT OR IGNORE INTO Siguientes (Documento, Siguiente) VALUES
  ('Ticket',   1),
  ('Cliente',  1),
  ('Articulo', 1),
  ('Inventario', 1),
  ('Entrada',  1),
  ('Cxc',      1),
  ('Caja',     1),
  ('Corte',    1),
  ('Kardex',   1),
  ('Plasticos',1),
  ('Importes', 1),
  ('Empresa',  1),
  ('Empleado', 1);

INSERT OR IGNORE INTO Movimiento (IdMovimiento, Descripcion) VALUES
  (1, 'VENTA'),
  (2, 'COMPRA'),
  (3, 'AJUSTE ENTRADA'),
  (4, 'AJUSTE SALIDA'),
  (5, 'TRASPASO ENTRADA'),
  (6, 'TRASPASO SALIDA');

INSERT OR IGNORE INTO Usuarios (IdUsuario, Nombre, Passwd, Stat, Nivel) VALUES
  (1, 'admin', 'admin', 1, 9);
`);

console.log("✅  Base de datos inicializada en:", DB_PATH);
db.close();
