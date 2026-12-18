    /* =====================================================================
       CONTENIDO DESDE JSON (fuente única)
       Todo el contenido educativo y de interfaz vive en contenido/*.json
       (castellano en contenido/es/, catalán en contenido/ca/). El
       ensamblador incrusta cada JSON en la página como bloque
       <script type="application/json" data-contenido="es/datos"> y este
       cargador lo lee. El resto de bloques JS son motor: lógica, selectores
       y patrones de seguridad del chat, sin contenido incrustado.
       ===================================================================== */
    var contenidoEnMemoria = {};
    // Muestra una sola vez un aviso visible y bilingüe de que el bloque de contenido «nombre» falta o está corrupto.
    function mostrarErrorContenido(nombre) {
      // JSON corrupto o ausente: aviso visible y bilingüe en vez de pantalla en blanco silenciosa.
      try {
        if (document.getElementById('error-contenido')) { return; }
        var enCatalan = window.BYTE_IA_CATALAN_ACTIVO !== false && /[?&]idioma=ca\b/.test(location.search);
        try { enCatalan = enCatalan || (window.BYTE_IA_CATALAN_ACTIVO !== false && localStorage.getItem('byte-ia-idioma') === 'ca'); } catch (error) { /* sin almacenamiento */ }
        var aviso = document.createElement('div');
        aviso.id = 'error-contenido';
        aviso.setAttribute('role', 'alert');
        aviso.style.cssText = 'position:fixed;inset:auto 1rem 1rem 1rem;z-index:9999;background:#7f1d1d;color:#fff;' +
          'padding:1rem;border-radius:.75rem;font:16px/1.45 system-ui,sans-serif;box-shadow:0 4px 24px rgba(0,0,0,.4)';
        aviso.textContent = enCatalan
          ? 'Hi ha hagut un problema en carregar el contingut (' + nombre + '). Torna a carregar la pàgina; si continua, avisa la persona docent.'
          : 'Ha habido un problema al cargar el contenido (' + nombre + '). Vuelve a cargar la página; si sigue pasando, avisa a tu docente.';
        (document.body || document.documentElement).appendChild(aviso);
      } catch (error) { /* el error original se relanza igualmente */ }
    }
    // Devuelve el contenido ya interpretado del bloque JSON con ese nombre, leyéndolo de la página la primera vez y guardándolo en memoria; si falta o está corrupto, avisa y lanza un error.
    function contenidoJSON(nombre) {
      if (!(nombre in contenidoEnMemoria)) {
        var bloque = document.querySelector('script[type="application/json"][data-contenido="' + nombre + '"]');
        if (!bloque) { mostrarErrorContenido(nombre); throw new Error('Falta el bloque de contenido ' + nombre); }
        try {
          contenidoEnMemoria[nombre] = JSON.parse(bloque.textContent);
        } catch (error) {
          mostrarErrorContenido(nombre);
          throw new Error('Contenido JSON corrupto en ' + nombre + ': ' + error.message);
        }
      }
      return contenidoEnMemoria[nombre];
    }
    // Texto de interfaz en castellano desde contenido/es/textos.json.
    // El catalán lo aplica js_idioma.js sobre el texto ya pintado, igual que antes.
    // Escapa texto de contenido o de la persona para insertarlo en HTML sin que se interprete como marcas (SEG4-01).
    function escaparHtml(texto) {
      return String(texto === undefined || texto === null ? '' : texto)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    // SVG legítimo del contenido (icono de misión, dibujo de escena) con lista blanca:
    // fuera guiones, objetos incrustados, enlaces y manejadores de eventos; las formas se quedan.
    function svgSeguroContenido(svg) {
      return String(svg === undefined || svg === null ? '' : svg)
        .replace(/<(script|foreignObject|iframe|object|embed|use|image|a|animate|set)\b[\s\S]*?(?:<\/\1\s*>|\/>)/gi, '')
        .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s(?:xlink:href|href|style)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    }
    // Texto de interfaz desde el JSON en español, o la propia clave si falta.
    function textoContenido(clave) {
      var textos = contenidoJSON('es/textos');
      return (clave in textos) ? textos[clave] : clave;
    }
