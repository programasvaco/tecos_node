/*------------------------------------------------------------------------
  sync-ticket-pago.p
  Marca un Ticket como COMPLETADO (pagado) en la API Web.
  Llamar cuando el cajero registra el pago en Progress.

  Uso:
    RUN sync-ticket-pago.p (
      INPUT Ticket.IdTicket,
      INPUT Ticket.Efectivo,
      INPUT Ticket.Pago,
      INPUT Ticket.Credito
    ).

  Progress 9.1d + MSXML
------------------------------------------------------------------------*/

DEFINE INPUT PARAMETER piIdTicket AS INTEGER NO-UNDO.
DEFINE INPUT PARAMETER pnEfectivo AS DECIMAL NO-UNDO.
DEFINE INPUT PARAMETER pnPago     AS DECIMAL NO-UNDO.
DEFINE INPUT PARAMETER pnCredito  AS INTEGER NO-UNDO.

{sync-utils.p}

DEFINE VARIABLE cJson   AS CHARACTER NO-UNDO.
DEFINE VARIABLE cResp   AS CHARACTER NO-UNDO.
DEFINE VARIABLE iStatus AS INTEGER   NO-UNDO.
DEFINE VARIABLE cUrl    AS CHARACTER NO-UNDO.

/* ── Construir JSON ─────────────────────────────────────────────────── */
cJson = '{' +
  '"Efectivo":' + fn-num( pnEfectivo         ) + ',' +
  '"Pago":'     + fn-num( pnPago             ) + ',' +
  '"Credito":'  + STRING( pnCredito          ) +
  '}'.

/* ── PATCH /tickets/:id/completar ───────────────────────────────────── */
cUrl = "{&API_BASE}" + "/tickets/" + STRING(piIdTicket) + "/completar".

RUN p-http-post (
  INPUT  "PATCH",
  INPUT  cUrl,
  INPUT  cJson,
  OUTPUT cResp,
  OUTPUT iStatus
).

/* ── Log ─────────────────────────────────────────────────────────────── */
IF iStatus = 200 OR iStatus = 201 THEN
  RUN p-log-sync (
    "OK  Ticket #" + STRING(piIdTicket) +
    " completado Pago=" + fn-num(pnPago)
  ).
ELSE DO:
  /* Si es 404 el ticket aún no existe en la web (fue creado solo en Progress)
     En ese caso no es un error crítico, solo lo registramos               */
  IF iStatus = 404 THEN
    RUN p-log-sync (
      "WARN Ticket #" + STRING(piIdTicket) +
      " no existe en web (creado solo en Progress)"
    ).
  ELSE
    RUN p-log-sync (
      "ERR Ticket #" + STRING(piIdTicket) +
      " HTTP=" + STRING(iStatus) +
      " " + SUBSTRING( cResp, 1, 120 )
    ).
END.
