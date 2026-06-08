const express = require("express");
const router  = express.Router();

const ClienteController  = require("../controllers/ClienteController");
const ArticuloController = require("../controllers/ArticuloController");
const TicketController   = require("../controllers/TicketController");
const EmpleadoController = require("../controllers/EmpleadoController");

// ═══════════════════════════════════════════════════════════════════════════
// CLIENTES
// ═══════════════════════════════════════════════════════════════════════════
router.get   ("/clientes",        ClienteController.list);
router.get   ("/clientes/:id",    ClienteController.get);
router.post  ("/clientes/sync",   ClienteController.sync);
router.post  ("/clientes",        ClienteController.create);
router.patch ("/clientes/:id",    ClienteController.update);
router.delete("/clientes/:id",    ClienteController.delete);

// ═══════════════════════════════════════════════════════════════════════════
// ARTÍCULOS + INVENTARIO
// ═══════════════════════════════════════════════════════════════════════════
router.get   ("/articulos/catalogo",                  ArticuloController.catalogo);
router.get   ("/articulos",                           ArticuloController.list);
router.get   ("/articulos/:id",                       ArticuloController.get);
router.post  ("/articulos/sync",                      ArticuloController.sync);
router.post  ("/articulos",                           ArticuloController.create);
router.patch ("/articulos/:id",                       ArticuloController.update);
router.get   ("/articulos/:id/inventario",            ArticuloController.listLotes);
router.post  ("/articulos/:id/inventario",            ArticuloController.createLote);
router.patch ("/articulos/:id/inventario/:idLote",    ArticuloController.updateLote);
router.post  ("/inventario/sync",                     ArticuloController.syncInventario);

// ═══════════════════════════════════════════════════════════════════════════
// TICKETS
// ═══════════════════════════════════════════════════════════════════════════
router.get   ("/tickets/pendientes",           TicketController.pendientes);
router.post  ("/tickets/pendientes",           TicketController.pendientes); // alias para Chilkat
router.get   ("/tickets",                      TicketController.list);
router.get   ("/tickets/:id",                  TicketController.get);
router.post  ("/tickets",                      TicketController.create);
router.post  ("/tickets/:id/items",            TicketController.addItem);
router.patch ("/tickets/:id/items/:idDet",     TicketController.updateItem);
router.delete("/tickets/:id/items/:idDet",     TicketController.removeItem);

// PATCH para el frontend web
router.patch ("/tickets/:id/completar",        TicketController.completar);
router.patch ("/tickets/:id/cancelar",         TicketController.cancelar);
router.patch ("/tickets/:id/entregar",         TicketController.entregar);

// POST alias para Progress 9.1d via Chilkat PostJson2 (no soporta PATCH nativo)
router.post  ("/tickets/:id/completar",        TicketController.completar);
router.post  ("/tickets/:id/cancelar",         TicketController.cancelar);
router.post  ("/tickets/:id/entregar",         TicketController.entregar);

// ═══════════════════════════════════════════════════════════════════════════
// EMPLEADOS
// ═══════════════════════════════════════════════════════════════════════════
router.get   ("/empleados",         EmpleadoController.list);
router.get   ("/empleados/:id",     EmpleadoController.get);
router.post  ("/empleados/sync",    EmpleadoController.sync);
router.post  ("/empleados",         EmpleadoController.create);

module.exports = router;
