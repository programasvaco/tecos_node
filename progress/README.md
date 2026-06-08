# Integración Progress 9.1d → API Web POS

## Archivos

| Archivo | Propósito |
|---|---|
| `sync-utils.p`         | Funciones compartidas: HTTP (MSXML), escape JSON, log |
| `sync-cliente.p`       | Sincroniza 1 cliente (llamar desde trigger WRITE) |
| `sync-articulo.p`      | Sincroniza 1 artículo + todos sus lotes |
| `sync-ticket-pago.p`   | Marca ticket como pagado en la web |
| `sync-carga-inicial.p` | Carga masiva completa (correr 1 sola vez) |

Todos los archivos deben estar en el mismo directorio de trabajo de Progress
(o en el PROPATH), ya que `sync-cliente.p` y los demás hacen `{sync-utils.p}`.

---

## Requisito

**MSXML 3.0** — viene instalado en Windows XP en adelante. No requiere instalar nada extra.

---

## Configuración

En `sync-utils.p`, línea `&GLOBAL-DEFINE API_BASE`:

```progress
&GLOBAL-DEFINE API_BASE "http://localhost:3000/api/v1"
```

Cambia `localhost` por la IP del servidor si Progress y el API corren en equipos distintos. Ejemplo:
```progress
&GLOBAL-DEFINE API_BASE "http://192.168.1.100:3000/api/v1"
```

---

## Paso 1 — Carga inicial

Correr **una sola vez** para poblar la base de datos web:

```progress
RUN sync-carga-inicial.p.
```

Revisa el archivo `sync-pos.log` que se genera en el directorio de trabajo.

---

## Paso 2 — Triggers automáticos

### Clientes — trigger WRITE

En el programa de mantenimiento de clientes, en el trigger del botón Guardar
(o directamente en el trigger `WRITE` si usas triggers de base de datos):

```progress
/* Al final del bloque de guardado de Cliente */
RUN sync-cliente.p ( INPUT Cliente.IdCliente ).
```

### Artículos / Inventario — trigger WRITE

En el programa de entradas o mantenimiento de inventario:

```progress
/* Al guardar un artículo o modificar un lote */
RUN sync-articulo.p ( INPUT Articulo.IdArticulo ).
```

> Si el trigger es en `Inventario`, primero obtén el IdArticulo:
> ```progress
> RUN sync-articulo.p ( INPUT Inventario.IdArticulo ).
> ```

### Pago de ticket

En el procedimiento que registra el pago del ticket en caja:

```progress
RUN sync-ticket-pago.p (
  INPUT Ticket.IdTicket,
  INPUT Ticket.Efectivo,
  INPUT Ticket.Pago,
  INPUT Ticket.Credito
).
```

---

## Log

Cada operación escribe en `sync-pos.log`:

```
05/06/2026 10:23:41 | OK  Cliente 42 Juan Pérez
05/06/2026 10:23:42 | OK  Articulo 7 Jitomate
05/06/2026 10:23:42 | OK  Inventario articulo 7 lotes sincronizados
05/06/2026 10:24:10 | OK  Ticket #318 completado Pago=450.00
05/06/2026 10:25:00 | ERR Cliente 99 HTTP=400 {"ok":false,"error":"..."}
```

---

## Flujo completo

```
Progress (cajero web)          API Web              Frontend Tablet
      │                           │                       │
      │  Pedido capturado         │                       │
      │◄──────────────────────────┼───────────────────────│
      │                           │  POST /tickets        │
      │                           │◄──────────────────────│
      │                           │                       │
      │  Cajero cobra en Progress │                       │
      │  sync-ticket-pago.p       │                       │
      │──────────────────────────►│  PATCH /tickets/:id/  │
      │                           │  completar            │
      │                           │──────────────────────►│
      │                           │  Ticket = Completado  │
```
