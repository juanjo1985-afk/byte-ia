    /* =====================================================================
       DICCIONARIO CASTELLANO → CATALÀ (parseo perezoso, TEC-07)
       --------------------------------------------------------------------
       Vive en contenido/ca/traducciones.json (fuente única) y el
       ensamblador lo escribe como traducciones-ca.js hermano, que la
       plantilla solo carga si el idioma activo es catalán (TEC-V3-07),
       con carga ordenada sin document.write (caso 16): en castellano ni
       se descarga ni se interpreta.
       Al cambiar de idioma la página se recarga, así que entonces sí
       se parsea. Se expone como window.BYTE_IA_CA para js_idioma.js.
       ===================================================================== */
    window.BYTE_IA_CATALAN_ACTIVO = window.BYTE_IA_CATALAN_ACTIVO === undefined
      ? /*__CATALAN_ACTIVO__*/true : window.BYTE_IA_CATALAN_ACTIVO;
    window.BYTE_IA_CA = (function () {
      let idioma = 'es';
      try {
        const pedido = /[?&]idioma=(es|ca)(?:&|$)/.exec(window.location.search);
        const guardado = localStorage.getItem('byte-ia-idioma');
        if (pedido) { idioma = pedido[1]; }
        else if (guardado === 'es' || guardado === 'ca') { idioma = guardado; }
      } catch (error) { /* sin almacenamiento: castellano */ }
      if (!window.BYTE_IA_CATALAN_ACTIVO || idioma !== 'ca') { return {}; }
      if (window.BYTE_IA_CA_DATOS) { return window.BYTE_IA_CA_DATOS; }
      try { return contenidoJSON('ca/traducciones'); } catch (error) { return {}; }
    })();
