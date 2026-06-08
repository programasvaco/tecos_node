/*------------------------------------------------------------------------
  sync-articulo.p
  Sincroniza UN Artículo y TODOS sus lotes de Inventario hacia la API.
  Llamar desde el trigger WRITE de Artículo o de Inventario.

  Uso:
    RUN sync-articulo.p ( INPUT Articulo.IdArticulo ).

  Progress 9.1d + MSXML
------------------------------------------------------------------------*/

DEFINE INPUT PARAMETER piIdArticulo AS INTEGER NO-UNDO.

{sync-utils.p}

DEFINE VARIABLE cJson    AS CHARACTER NO-UNDO.
DEFINE VARIABLE cResp    AS CHARACTER NO-UNDO.
DEFINE VARIABLE iStatus  AS INTEGER   NO-UNDO.
DEFINE VARIABLE cUrl     AS CHARACTER NO-UNDO.
DEFINE VARIABLE cNombre  AS CHARACTER NO-UNDO.
DEFINE VARIABLE cUnidad  AS CHARACTER NO-UNDO.
DEFINE VARIABLE cNomTic  AS CHARACTER NO-UNDO.
DEFINE VARIABLE cVariedad AS CHARACTER NO-UNDO.
DEFINE VARIABLE lPrimero AS LOGICAL   NO-UNDO.

/* ════════════════════════════════════════════════════════════════════
   1. Sincronizar Artículo
   ════════════════════════════════════════════════════════════════════ */
FIND FIRST Articulo
  WHERE Articulo.IdArticulo = piIdArticulo
  NO-LOCK NO-ERROR.

IF NOT AVAILABLE Articulo THEN DO:
  RUN p-log-sync ( "Articulo " + STRING(piIdArticulo) + " no encontrado" ).
  RETURN.
END.

cNombre = fn-escape-json( TRIM( Articulo.Nombre ) ).
cUnidad = fn-escape-json( TRIM( Articulo.Unidad ) ).
cNomTic = fn-escape-json( TRIM( Articulo.NomTic ) ).

cJson = '{' +
  '"IdArticulo":' + STRING( Articulo.IdArticulo ) + ',' +
  '"Nombre":"'    + cNombre                        + '",' +
  '"Unidad":"'    + cUnidad                        + '",' +
  '"NomTic":"'    + cNomTic                        + '",' +
  '"orden":'      + STRING( Articulo.orden        ) + ',' +
  '"Stat":'       + STRING( Articulo.Stat         ) +
  '}'.

cUrl = "{&API_BASE}" + "/articulos/sync".

RUN p-http-post (
  INPUT  "POST",
  INPUT  cUrl,
  INPUT  cJson,
  OUTPUT cResp,
  OUTPUT iStatus
).

IF iStatus <> 200 AND iStatus <> 201 THEN DO:
  RUN p-log-sync (
    "ERR Articulo " + STRING(piIdArticulo) +
    " HTTP=" + STRING(iStatus) +
    " " + SUBSTRING( cResp, 1, 120 )
  ).
  RETURN.
END.

RUN p-log-sync ( "OK  Articulo " + STRING(piIdArticulo) + " " + TRIM(Articulo.Nombre) ).

/* ════════════════════════════════════════════════════════════════════
   2. Sincronizar todos los lotes de Inventario del artículo
      Usamos el endpoint /inventario/sync con un array JSON
   ════════════════════════════════════════════════════════════════════ */
cJson    = "[".
lPrimero = TRUE.

FOR EACH Inventario
  WHERE Inventario.IdArticulo = piIdArticulo
  NO-LOCK:

  cVariedad = fn-escape-json( TRIM( Inventario.Variedad ) ).

  IF NOT lPrimero THEN cJson = cJson + ",".
  lPrimero = FALSE.

  cJson = cJson +
    '{' +
    '"IdLote":'      + STRING( Inventario.IdLote      ) + ',' +
    '"IdArticulo":'  + STRING( Inventario.IdArticulo  ) + ',' +
    '"Variedad":"'   + cVariedad                         + '",' +
    '"PrecioLista":' + fn-num( Inventario.PrecioLista ) + ',' +
    '"PrecioMin":'   + fn-num( Inventario.PrecioMin   ) + ',' +
    '"Costo":'       + fn-num( Inventario.Costo       ) + ',' +
    '"Existencia":'  + fn-num( Inventario.Existencia  ) + ',' +
    '"ExstBtCj":'    + fn-num( Inventario.ExstBtCj    ) + ',' +
    '"Stat":'        + STRING( Inventario.Stat        ) +
    '}'.

END. /* FOR EACH Inventario */

cJson = cJson + "]".

/* Si no había lotes, no llamamos */
IF lPrimero THEN DO:
  RUN p-log-sync ( "INFO Articulo " + STRING(piIdArticulo) + " sin lotes de inventario" ).
  RETURN.
END.

cUrl = "{&API_BASE}" + "/inventario/sync".

RUN p-http-post (
  INPUT  "POST",
  INPUT  cUrl,
  INPUT  cJson,
  OUTPUT cResp,
  OUTPUT iStatus
).

IF iStatus = 200 OR iStatus = 201 THEN
  RUN p-log-sync (
    "OK  Inventario articulo " + STRING(piIdArticulo) +
    " lotes sincronizados"
  ).
ELSE
  RUN p-log-sync (
    "ERR Inventario articulo " + STRING(piIdArticulo) +
    " HTTP=" + STRING(iStatus) +
    " " + SUBSTRING( cResp, 1, 120 )
  ).
