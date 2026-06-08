/*------------------------------------------------------------------------
  sync-utils.p
  Utilidades compartidas para sincronización con API Web (POS)
  Requiere: MSXML 3.0+ (viene con Windows XP en adelante)
  Progress 9.1d
------------------------------------------------------------------------*/

/* ── Configuración ──────────────────────────────────────────────────────
   Cambia esta URL si el servidor corre en otra IP/puerto               */
&GLOBAL-DEFINE API_BASE "http://localhost:3000/api/v1"

/* ════════════════════════════════════════════════════════════════════════
   FUNCIÓN: fn-escape-json
   Escapa caracteres especiales para incluir un string dentro de JSON
   ════════════════════════════════════════════════════════════════════════ */
FUNCTION fn-escape-json RETURNS CHARACTER
  ( INPUT pcStr AS CHARACTER ) :

  /* Barra invertida primero, luego comillas, luego control chars */
  pcStr = REPLACE( pcStr, "~\",   "~\~\" ).
  pcStr = REPLACE( pcStr, '"',    '~\"'  ).
  pcStr = REPLACE( pcStr, CHR(13), "" ).
  pcStr = REPLACE( pcStr, CHR(10), "\n" ).
  pcStr = REPLACE( pcStr, CHR(9),  "\t" ).
  RETURN pcStr.

END FUNCTION.

/* ════════════════════════════════════════════════════════════════════════
   FUNCIÓN: fn-num
   Formatea un número decimal para JSON (sin separador de miles, punto)
   ════════════════════════════════════════════════════════════════════════ */
FUNCTION fn-num RETURNS CHARACTER
  ( INPUT pnVal AS DECIMAL ) :

  DEFINE VARIABLE cVal AS CHARACTER NO-UNDO.
  cVal = TRIM( STRING( pnVal, ">>>>>>>>>>9.99" ) ).
  /* Quitar ceros finales innecesarios y punto si no hace falta */
  DO WHILE RIGHT-TRIM(cVal,"0") <> cVal :
    cVal = RIGHT-TRIM( cVal, "0" ).
  END.
  IF RIGHT-TRIM( cVal, "." ) <> cVal THEN
    cVal = RIGHT-TRIM( cVal, "." ).
  RETURN cVal.

END FUNCTION.

/* ════════════════════════════════════════════════════════════════════════
   PROCEDIMIENTO: p-http-post
   Realiza POST/PATCH con MSXML y devuelve el body de la respuesta
   INPUT:  pcMethod  — "POST" | "PATCH"
           pcUrl     — URL completa
           pcBody    — JSON string
   OUTPUT: pcResp    — Respuesta JSON (string)
           piStatus  — HTTP status code (200, 201, 400, etc.)
   ════════════════════════════════════════════════════════════════════════ */
PROCEDURE p-http-post :

  DEFINE INPUT  PARAMETER pcMethod  AS CHARACTER NO-UNDO.
  DEFINE INPUT  PARAMETER pcUrl     AS CHARACTER NO-UNDO.
  DEFINE INPUT  PARAMETER pcBody    AS CHARACTER NO-UNDO.
  DEFINE OUTPUT PARAMETER pcResp    AS CHARACTER NO-UNDO.
  DEFINE OUTPUT PARAMETER piStatus  AS INTEGER   NO-UNDO.

  DEFINE VARIABLE oHttp   AS COM-HANDLE NO-UNDO.
  DEFINE VARIABLE oStream AS COM-HANDLE NO-UNDO.

  piStatus = 0.
  pcResp   = "".

  CREATE "MSXML2.XMLHTTP.3.0" oHttp NO-ERROR.
  IF NOT VALID-HANDLE( oHttp ) THEN DO:
    /* Intentar versión genérica */
    CREATE "MSXML2.XMLHTTP" oHttp NO-ERROR.
    IF NOT VALID-HANDLE( oHttp ) THEN DO:
      pcResp   = '{"ok":false,"error":"No se pudo crear MSXML2.XMLHTTP"}' .
      piStatus = -1.
      RETURN.
    END.
  END.

  oHttp:open( pcMethod, pcUrl, FALSE ).   /* FALSE = sincrónico */
  oHttp:setRequestHeader( "Content-Type", "application/json" ).
  oHttp:setRequestHeader( "Accept",       "application/json" ).
  oHttp:send( pcBody ).

  piStatus = oHttp:status.
  pcResp   = oHttp:responseText.

  RELEASE OBJECT oHttp NO-ERROR.

END PROCEDURE.

/* ════════════════════════════════════════════════════════════════════════
   PROCEDIMIENTO: p-log-sync
   Escribe una línea en el archivo de log de sincronización
   ════════════════════════════════════════════════════════════════════════ */
PROCEDURE p-log-sync :

  DEFINE INPUT PARAMETER pcMensaje AS CHARACTER NO-UNDO.

  DEFINE VARIABLE cFecha AS CHARACTER NO-UNDO.
  cFecha = STRING( TODAY, "99/99/9999" ) + " " +
           STRING( TIME,  "HH:MM:SS"   ).

  OUTPUT TO VALUE( "sync-pos.log" ) APPEND.
    PUT UNFORMATTED cFecha + " | " + pcMensaje SKIP.
  OUTPUT CLOSE.

END PROCEDURE.
