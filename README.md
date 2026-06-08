# POS API — Punto de Venta

API REST en Node.js + Express + SQLite que replica el esquema Progress del sistema POS.

## Stack
| Capa | Tecnología |
|---|---|
| Servidor | Node.js + Express 4 |
| Base de datos | SQLite vía `better-sqlite3` |
| ORM | Queries directas (sin ORM) |
| Puerto default | 3000 |

---

## Instalación y arranque

```bash
npm install
npm run init-db     # crea data/pos.db con todas las tablas
npm run dev         # desarrollo con hot-reload
npm start           # producción
```

---

## Estructura del proyecto

```
pos-api/
├── data/                   # ← pos.db se genera aquí
├── src/
│   ├── index.js            # Entrada Express
│   ├── db/
│   │   ├── init.js         # DDL completo (ejecutar 1 sola vez)
│   │   └── connection.js   # Singleton de conexión
│   ├── models/
│   │   ├── BaseModel.js    # nextId() — equivale a "siguientes" de Progress
│   │   ├── ClienteModel.js
│   │   ├── ArticuloModel.js  # incluye Inventario/Lotes
│   │   ├── TicketModel.js
│   │   └── EmpleadoModel.js
│   ├── controllers/        # Uno por entidad
│   └── routes/index.js     # Todas las rutas declaradas
```

---

## Tablas (equivalentes al .df de Progress)

| Tabla SQLite | Tabla Progress | Área |
|---|---|---|
| `Empresa`     | Empresa      | CONFIG   |
| `Usuarios`    | Usuarios     | CONFIG   |
| `Siguientes`  | siguientes   | CONFIG   |
| `Cliente`     | Cliente      | COBRANZA |
| `Cxc`         | Cxc          | COBRANZA |
| `DetCxc`      | DetCxc       | COBRANZA |
| `Articulo`    | Articulo     | ALMACEN  |
| `Inventario`  | Inventario   | ALMACEN  |
| `Empleado`    | empleado     | ALMACEN  |
| `Kardex`      | Kardex       | ALMACEN  |
| `Movimiento`  | Movimiento   | ALMACEN  |
| `Entrada`     | Entrada      | COMPRAS  |
| `DetEntrada`  | DetEntrada   | COMPRAS  |
| `Ticket`      | Ticket       | VENTAS   |
| `DetTicket`   | DetTicket    | VENTAS   |
| `Cajon`       | Cajon        | VENTAS   |
| `Caja`        | Caja         | VENTAS   |
| `Corte`       | Corte        | VENTAS   |

---

## Endpoints

Base URL: `http://localhost:3000/api/v1`

### Clientes
| Método | Ruta | Descripción |
|---|---|---|
| GET    | `/clientes`          | Lista (query: `stat`, `q`) |
| GET    | `/clientes/:id`      | Detalle |
| POST   | `/clientes`          | Crear |
| POST   | `/clientes/sync`     | **Sync desde Progress** (upsert masivo) |
| PATCH  | `/clientes/:id`      | Actualizar |
| DELETE | `/clientes/:id`      | Baja lógica |

### Artículos + Inventario
| Método | Ruta | Descripción |
|---|---|---|
| GET    | `/articulos/catalogo`                      | Catálogo con lotes (para POS) |
| GET    | `/articulos`                               | Lista (query: `stat`, `q`) |
| GET    | `/articulos/:id`                           | Detalle + lotes |
| POST   | `/articulos`                               | Crear |
| POST   | `/articulos/sync`                          | **Sync desde Progress** |
| PATCH  | `/articulos/:id`                           | Actualizar |
| GET    | `/articulos/:id/inventario`                | Lotes del artículo |
| POST   | `/articulos/:id/inventario`                | Crear lote |
| PATCH  | `/articulos/:id/inventario/:idLote`        | Actualizar lote |
| POST   | `/inventario/sync`                         | **Sync de lotes desde Progress** |

### Tickets (Pedidos / Ventas)
| Método | Ruta | Descripción |
|---|---|---|
| GET    | `/tickets`                         | Lista (query: `stat`, `fecha`, `idCliente`, `limit`, `offset`) |
| GET    | `/tickets/pendientes`              | Shortcut stat=0 |
| GET    | `/tickets/:id`                     | Ticket completo con detalle |
| POST   | `/tickets`                         | **Crear pedido** |
| POST   | `/tickets/:id/items`               | Agregar ítem |
| PATCH  | `/tickets/:id/items/:idDet`        | Modificar ítem |
| DELETE | `/tickets/:id/items/:idDet`        | Eliminar ítem |
| PATCH  | `/tickets/:id/completar`           | **Marcar pagado** (llamado desde Progress) |
| PATCH  | `/tickets/:id/cancelar`            | Cancelar |
| PATCH  | `/tickets/:id/entregar`            | Marcar entregado |

### Empleados
| Método | Ruta | Descripción |
|---|---|---|
| GET    | `/empleados`         | Lista |
| GET    | `/empleados/:id`     | Detalle |
| POST   | `/empleados`         | Crear |
| POST   | `/empleados/sync`    | **Sync desde Progress** |

---

## Ejemplos de uso

### Crear pedido
```json
POST /api/v1/tickets
{
  "IdCliente": 1,
  "IdEmple": 1,
  "items": [
    { "IdArticulo": 10, "IdLote": 5, "Cantidad": 2, "Precio": 150.00 },
    { "IdArticulo": 12, "IdLote": 8, "Cantidad": 1, "Precio": 80.00 }
  ]
}
```

### Sincronizar clientes desde Progress (POST masivo)
```json
POST /api/v1/clientes/sync
[
  { "IdCliente": 1, "Nombre": "Juan Pérez", "Stat": 1 },
  { "IdCliente": 2, "Nombre": "María García", "Stat": 1 }
]
```

### Marcar ticket como pagado (desde Progress)
```json
PATCH /api/v1/tickets/42/completar
{
  "Efectivo": 400.00,
  "Pago": 400.00,
  "Credito": 0
}
```

---

## Estatus del Ticket

| Valor | Significado |
|---|---|
| 0 | Pendiente (pedido capturado, no pagado) |
| 1 | Completado (pagado en el programa Progress) |
| 2 | Cancelado |

## StatEnt del Ticket
| Valor | Significado |
|---|---|
| 0 | No entregado |
| 1 | Entregado |
