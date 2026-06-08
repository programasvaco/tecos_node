/*------------------------------------------------------------------------
  sync-cliente.p
  Sincroniza UN registro de Cliente hacia la API Web.
  Llamar desde el trigger WRITE del programa de clientes.

  Uso:
    RUN sync-cliente.p ( INPUT Cliente.IdCliente ).

  Progress 9.1d + MSXML
------------------------------------------------------------------------*/

DEFINE INPUT PARAMETER piIdCliente AS INTEGER NO-UNDO.

/* Incluir utilidades */
{sync-utils.p}

DEFINE VARIABLE cJson    AS CHARACTER NO-UNDO.
DEFINE VARIABLE cResp    AS CHARACTER NO-UNDO.
DEFINE VARIABLE iStatus  AS INTEGER   NO-UNDO.
DEFINE VARIABLE cUrl     AS CHARACTER NO-UNDO.
DEFINE VARIABLE cNombre  AS CHARACTER NO-UNDO.
DEFINE VARIABLE cApodo   AS CHARACTER NO-UNDO.
DEFINE VARIABLE cCiudad  AS CHARACTER NO-UNDO.
DEFINE VARIABLE cDom     AS CHARACTER NO-UNDO.
DEFINE VARIABLE cRfc     AS CHARACTER NO-UNDO.

/* ── Leer el registro ──────────────────────────────────────────────── */
FIND FIRST Cliente
  WHERE Cliente.IdCliente = piIdCliente
  NO-LOCK NO-ERROR.

IF NOT AVAILABLE Cliente THEN DO:
  RUN p-log-sync ( "Cliente " + STRING(piIdCliente) + " no encontrado" ).
  RETURN.
END.

/* ── Escapar strings ───────────────────────────────────────────────── */
cNombre = fn-escape-json( TRIM( Cliente.Nombre   ) ).
cApodo  = fn-escape-json( TRIM( Cliente.Apodo    ) ).
cCiudad = fn-escape-json( TRIM( Cliente.Ciudad   ) ).
cDom    = fn-escape-json( TRIM( Cliente.Domicilio) ).
cRfc    = fn-escape-json( TRIM( Cliente.RFC      ) ).

/* ── Construir JSON ────────────────────────────────────────────────── */
cJson = '{' +
  '"IdCliente":'  + STRING( Cliente.IdCliente )   + ',' +
  '"Nombre":"'    + cNombre                        + '",' +
  '"Apodo":"'     + cApodo                         + '",' +
  '"Ciudad":"'    + cCiudad                        + '",' +
  '"Domicilio":"' + cDom                           + '",' +
  '"RFC":"'       + cRfc                           + '",' +
  '"Saldo":'      + fn-num( Cliente.Saldo        ) + ',' +
  '"SaldoCajas":' + STRING( Cliente.SaldoCajas   ) + ',' +
  '"SalCajasR":'  + fn-num( Cliente.SalCajasR    ) + ',' +
  '"SalCjChica":' + fn-num( Cliente.SalCjChica   ) + ',' +
  '"Stat":'       + STRING( Cliente.Stat         ) +
  '}'.

/* ── Llamar API (upsert) ────────────────────────────────────────────── */
cUrl = "{&API_BASE}" + "/clientes/sync".

RUN p-http-post (
  INPUT  "POST",
  INPUT  cUrl,
  INPUT  cJson,
  OUTPUT cResp,
  OUTPUT iStatus
).

/* ── Log ────────────────────────────────────────────────────────────── */
IF iStatus = 200 OR iStatus = 201 THEN
  RUN p-log-sync ( "OK  Cliente " + STRING(piIdCliente) + " " + TRIM(Cliente.Nombre) )
.
ELSE
  RUN p-log-sync (
    "ERR Cliente " + STRING(piIdCliente) +
    " HTTP=" + STRING(iStatus) +
    " " + SUBSTRING( cResp, 1, 120 )
  ).
