const express = require("express");
const router  = express.Router();

const ClienteController  = require("../controllers/ClienteController");
const ArticuloController = require("../controllers/ArticuloController");
const TicketController   = require("../controllers/TicketController");
const EmpleadoController = require("../controllers/EmpleadoController");

// ═══════════════════════════════════════════════════════════════════════════
// CLIENTES
// ═══════════════════════════════════════════════════════════════════════════
// GET    /clientes                  — listar (query: stat, q)
// GET    /clientes/:id              — detalle
// POST   /clientes                  — crear
// POST   /clientes/sync             — upsert masivo desde Progress
// PATCH  /clientes/:id              — actualizar
// DELETE /clientes/:id              — baja lógica (Stat=0)

router.get   ("/clientes",        ClienteController.list);
router.get   ("/clientes/:id",    ClienteController.get);
router.post  ("/clientes/sync",   ClienteController.sync);   // antes del POST /:id
router.post  ("/clientes",        ClienteController.create);
router.patch ("/clientes/:id",    ClienteController.update);
router.delete("/clientes/:id",    ClienteController.delete);

// ═══════════════════════════════════════════════════════════════════════════
// ARTÍCULOS
// ═══════════════════════════════════════════════════════════════════════════
// GET    /articulos                 — listar (query: stat, q)
// GET    /articulos/catalogo        — catálogo con inventario (para POS)
// GET    /articulos/:id             — detalle con sus lotes
// POST   /articulos                 — crear
// POST   /articulos/sync            — upsert masivo
// PATCH  /articulos/:id             — actualizar
//
// GET    /articulos/:id/inventario  — lotes del artículo
// POST   /articulos/:id/inventario  — crear lote
// PATCH  /articulos/:id/inventario/:idLote — actualizar lote
//
// POST   /inventario/sync           — upsert masivo de lotes

router.get   ("/articulos/catalogo",                       ArticuloController.catalogo);
router.get   ("/articulos",                                ArticuloController.list);
router.get   ("/articulos/:id",                            ArticuloController.get);
router.post  ("/articulos/sync",                           ArticuloController.sync);
router.post  ("/articulos",                                ArticuloController.create);
router.patch ("/articulos/:id",                            ArticuloController.update);
router.get   ("/articulos/:id/inventario",                 ArticuloController.listLotes);
router.post  ("/articulos/:id/inventario",                 ArticuloController.createLote);
router.patch ("/articulos/:id/inventario/:idLote",         ArticuloController.updateLote);
router.post  ("/inventario/sync",                          ArticuloController.syncInventario);

// ═══════════════════════════════════════════════════════════════════════════
// TICKETS (PEDIDOS / VENTAS)
// ═══════════════════════════════════════════════════════════════════════════
// GET    /tickets                   — listar (query: stat, fecha, idCliente, limit, offset)
// GET    /tickets/pendientes        — shortcut para stat=0
// GET    /tickets/:id               — ticket completo con detalle
// POST   /tickets                   — crear pedido
// POST   /tickets/:id/items         — agregar ítem
// PATCH  /tickets/:id/items/:idDet  — modificar cantidad/precio de un ítem
// DELETE /tickets/:id/items/:idDet  — quitar ítem
// PATCH  /tickets/:id/completar     — marcar pagado (desde Progress)
// PATCH  /tickets/:id/cancelar      — cancelar
// PATCH  /tickets/:id/entregar      — marcar entregado

router.get   ("/tickets/pendientes",              TicketController.pendientes);
router.get   ("/tickets",                         TicketController.list);
router.get   ("/tickets/:id",                     TicketController.get);
router.post  ("/tickets",                         TicketController.create);
router.post  ("/tickets/:id/items",               TicketController.addItem);
router.patch ("/tickets/:id/items/:idDet",        TicketController.updateItem);
router.delete("/tickets/:id/items/:idDet",        TicketController.removeItem);
router.patch ("/tickets/:id/completar",           TicketController.completar);
router.patch ("/tickets/:id/cancelar",            TicketController.cancelar);
router.patch ("/tickets/:id/entregar",            TicketController.entregar);

// ═══════════════════════════════════════════════════════════════════════════
// EMPLEADOS
// ═══════════════════════════════════════════════════════════════════════════
router.get   ("/empleados",         EmpleadoController.list);
router.get   ("/empleados/:id",     EmpleadoController.get);
router.post  ("/empleados/sync",    EmpleadoController.sync);
router.post  ("/empleados",         EmpleadoController.create);

module.exports = router;
