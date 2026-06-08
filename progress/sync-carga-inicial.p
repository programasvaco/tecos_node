/*------------------------------------------------------------------------
  sync-carga-inicial.p
  Carga masiva inicial: envía TODOS los clientes, artículos e inventario.
  Correr una sola vez para poblar la base web, o cuando se requiera
  una resincronización completa.

  Uso desde el menú Progress:
    RUN sync-carga-inicial.p.

  Progress 9.1d + MSXML
------------------------------------------------------------------------*/

{sync-utils.p}

DEFINE VARIABLE cJson    AS CHARACTER NO-UNDO.
DEFINE VARIABLE cResp    AS CHARACTER NO-UNDO.
DEFINE VARIABLE iStatus  AS INTEGER   NO-UNDO.
DEFINE VARIABLE cUrl     AS CHARACTER NO-UNDO.
DEFINE VARIABLE lPrimero AS LOGICAL   NO-UNDO.
DEFINE VARIABLE cNombre  AS CHARACTER NO-UNDO.
DEFINE VARIABLE cApodo   AS CHARACTER NO-UNDO.
DEFINE VARIABLE cCiudad  AS CHARACTER NO-UNDO.
DEFINE VARIABLE cDom     AS CHARACTER NO-UNDO.
DEFINE VARIABLE cRfc     AS CHARACTER NO-UNDO.
DEFINE VARIABLE cUnidad  AS CHARACTER NO-UNDO.
DEFINE VARIABLE cNomTic  AS CHARACTER NO-UNDO.
DEFINE VARIABLE cVariedad AS CHARACTER NO-UNDO.
DEFINE VARIABLE iCont    AS INTEGER   NO-UNDO.

MESSAGE "Iniciando carga inicial hacia API Web..." VIEW-AS ALERT-BOX INFORMATION.

/* ════════════════════════════════════════════════════════════════════
   1. CLIENTES
   ════════════════════════════════════════════════════════════════════ */
cJson    = "[".
lPrimero = TRUE.
iCont    = 0.

FOR EACH Cliente
  WHERE Cliente.Stat = 1
  NO-LOCK:

  cNombre = fn-escape-json( TRIM( Cliente.Nombre    ) ).
  cApodo  = fn-escape-json( TRIM( Cliente.Apodo     ) ).
  cCiudad = fn-escape-json( TRIM( Cliente.Ciudad    ) ).
  cDom    = fn-escape-json( TRIM( Cliente.Domicilio ) ).
  cRfc    = fn-escape-json( TRIM( Cliente.RFC       ) ).

  IF NOT lPrimero THEN cJson = cJson + ",".
  lPrimero = FALSE.

  cJson = cJson +
    '{' +
    '"IdCliente":'  + STRING( Cliente.IdCliente  ) + ',' +
    '"Nombre":"'    + cNombre                       + '",' +
    '"Apodo":"'     + cApodo                        + '",' +
    '"Ciudad":"'    + cCiudad                       + '",' +
    '"Domicilio":"' + cDom                          + '",' +
    '"RFC":"'       + cRfc                          + '",' +
    '"Saldo":'      + fn-num( Cliente.Saldo       ) + ',' +
    '"SaldoCajas":' + STRING( Cliente.SaldoCajas  ) + ',' +
    '"SalCajasR":'  + fn-num( Cliente.SalCajasR   ) + ',' +
    '"SalCjChica":' + fn-num( Cliente.SalCjChica  ) + ',' +
    '"Stat":'       + STRING( Cliente.Stat        ) +
    '}'.

  iCont = iCont + 1.

  /* Enviar en bloques de 50 para no exceder límite de string */
  IF iCont MOD 50 = 0 THEN DO:
    cJson = cJson + "]".
    cUrl  = "{&API_BASE}" + "/clientes/sync".
    RUN p-http-post ( INPUT "POST", INPUT cUrl, INPUT cJson,
                      OUTPUT cResp, OUTPUT iStatus ).
    RUN p-log-sync ( "Clientes bloque " + STRING(iCont) +
                     " HTTP=" + STRING(iStatus) ).
    cJson    = "[".
    lPrimero = TRUE.
  END.

END. /* FOR EACH Cliente */

/* Último bloque */
IF NOT lPrimero THEN DO:
  cJson = cJson + "]".
  cUrl  = "{&API_BASE}" + "/clientes/sync".
  RUN p-http-post ( INPUT "POST", INPUT cUrl, INPUT cJson,
                    OUTPUT cResp, OUTPUT iStatus ).
  RUN p-log-sync ( "Clientes total=" + STRING(iCont) +
                   " HTTP=" + STRING(iStatus) ).
END.

/* ════════════════════════════════════════════════════════════════════
   2. ARTÍCULOS
   ════════════════════════════════════════════════════════════════════ */
cJson    = "[".
lPrimero = TRUE.
iCont    = 0.

FOR EACH Articulo
  WHERE Articulo.Stat = 1
  NO-LOCK:

  cNombre = fn-escape-json( TRIM( Articulo.Nombre ) ).
  cUnidad = fn-escape-json( TRIM( Articulo.Unidad ) ).
  cNomTic = fn-escape-json( TRIM( Articulo.NomTic ) ).

  IF NOT lPrimero THEN cJson = cJson + ",".
  lPrimero = FALSE.

  cJson = cJson +
    '{' +
    '"IdArticulo":' + STRING( Articulo.IdArticulo ) + ',' +
    '"Nombre":"'    + cNombre                        + '",' +
    '"Unidad":"'    + cUnidad                        + '",' +
    '"NomTic":"'    + cNomTic                        + '",' +
    '"orden":'      + STRING( Articulo.orden        ) + ',' +
    '"Stat":'       + STRING( Articulo.Stat         ) +
    '}'.

  iCont = iCont + 1.

  IF iCont MOD 50 = 0 THEN DO:
    cJson = cJson + "]".
    cUrl  = "{&API_BASE}" + "/articulos/sync".
    RUN p-http-post ( INPUT "POST", INPUT cUrl, INPUT cJson,
                      OUTPUT cResp, OUTPUT iStatus ).
    RUN p-log-sync ( "Articulos bloque " + STRING(iCont) +
                     " HTTP=" + STRING(iStatus) ).
    cJson    = "[".
    lPrimero = TRUE.
  END.

END. /* FOR EACH Articulo */

IF NOT lPrimero THEN DO:
  cJson = cJson + "]".
  cUrl  = "{&API_BASE}" + "/articulos/sync".
  RUN p-http-post ( INPUT "POST", INPUT cUrl, INPUT cJson,
                    OUTPUT cResp, OUTPUT iStatus ).
  RUN p-log-sync ( "Articulos total=" + STRING(iCont) +
                   " HTTP=" + STRING(iStatus) ).
END.

/* ════════════════════════════════════════════════════════════════════
   3. INVENTARIO (todos los lotes activos)
   ════════════════════════════════════════════════════════════════════ */
cJson    = "[".
lPrimero = TRUE.
iCont    = 0.

FOR EACH Inventario
  WHERE Inventario.Stat = 1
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

  iCont = iCont + 1.

  IF iCont MOD 100 = 0 THEN DO:
    cJson = cJson + "]".
    cUrl  = "{&API_BASE}" + "/inventario/sync".
    RUN p-http-post ( INPUT "POST", INPUT cUrl, INPUT cJson,
                      OUTPUT cResp, OUTPUT iStatus ).
    RUN p-log-sync ( "Inventario bloque " + STRING(iCont) +
                     " HTTP=" + STRING(iStatus) ).
    cJson    = "[".
    lPrimero = TRUE.
  END.

END. /* FOR EACH Inventario */

IF NOT lPrimero THEN DO:
  cJson = cJson + "]".
  cUrl  = "{&API_BASE}" + "/inventario/sync".
  RUN p-http-post ( INPUT "POST", INPUT cUrl, INPUT cJson,
                    OUTPUT cResp, OUTPUT iStatus ).
  RUN p-log-sync ( "Inventario total=" + STRING(iCont) +
                   " HTTP=" + STRING(iStatus) ).
END.

MESSAGE
  "Carga inicial completada." SKIP
  "Revisa sync-pos.log para ver el detalle."
  VIEW-AS ALERT-BOX INFORMATION.
