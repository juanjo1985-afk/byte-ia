    /* =====================================================================
       CARGADOR DE MÓDULO + ACTIVADOR DE FUENTE DE TEORÍA
       --------------------------------------------------------------------
       Fuente de la teoría de misiones:
         - «html»  → mision.explicacion de js_datos.js (por defecto; funciona en file://)
         - «json»  → modulos/ai-criterio/datos/misiones/mision-XX.json (requiere HTTP)
         - «auto»  → intenta JSON y, si falta, usa HTML

       Cómo activarlo:
         1. URL:  index.html?teoria=json | ?teoria=html | ?teoria=auto
         2. localStorage clave «byte-ia-fuente-teoria»
         3. ByteCargadorModulo.fijarFuenteTeoria('json') y reconstruirActividades()

       Las actividades (juegos) siguen siempre en el motor JS.
       ===================================================================== */

    const ByteCargadorModulo = (function () {
      const CLAVE_FUENTE_TEORIA = 'byte-ia-fuente-teoria';
      const FUENTES_VALIDAS = { html: true, json: true, auto: true };
      const teoriaJsonEnMemoria = Object.create(null);

      const ESQUEMA_RESUMEN = {
        requeridosModulo: ['id', 'nombre', 'totalMisiones', 'etapas', 'misiones'],
        requeridosMision: ['numero', 'etapa', 'titulo'],
        tiposActividadConocidos: [
          'tarjetas', 'elecciones', 'taller', 'caza', 'laboratorio',
          'custom-mision-10', 'pendiente-migracion'
        ]
      };

      // Devuelve el esquema resumen que se exige a un módulo cargado desde JSON: campos requeridos y tipos de actividad conocidos.
      function describirEsquema() {
        return ESQUEMA_RESUMEN;
      }

      // Comprueba que un módulo traído de JSON trae los campos requeridos y que el número de misiones cuadra; devuelve { valido, errores }.
      function validarResumen(modulo) {
        const errores = [];
        if (!modulo || typeof modulo !== 'object') {
          return { valido: false, errores: [textoContenido('el-modulo-no-es-un-objeto')] };
        }
        ESQUEMA_RESUMEN.requeridosModulo.forEach(function (campo) {
          if (modulo[campo] === undefined || modulo[campo] === null) {
            errores.push(textoContenido('falta-el-campo') + campo + '»');
          }
        });
        if (Array.isArray(modulo.misiones)) {
          if (modulo.totalMisiones && modulo.misiones.length !== modulo.totalMisiones) {
            errores.push(textoContenido('totalmisiones-no-coincide-con-misiones-length'));
          }
          modulo.misiones.forEach(function (m, i) {
            ESQUEMA_RESUMEN.requeridosMision.forEach(function (campo) {
              if (!m || m[campo] === undefined) {
                errores.push(textoContenido('mision-indice') + i + ': falta «' + campo + '»');
              }
            });
          });
        } else if (modulo.misiones !== undefined) {
          errores.push(textoContenido('misiones-debe-ser-un-array'));
        }
        return { valido: errores.length === 0, errores: errores };
      }

      // Solo se descarga JSON por http(s): abierta como archivo local (file://) la
      // página ya lleva el contenido incrustado y un fetch solo dejaría un error
      // de consola (la matriz y el QA cuentan los console.error, QA-01).
      function puedeDescargarJson() {
        return typeof fetch === 'function' && /^https?:$/.test(window.location.protocol);
      }

      // Descarga y valida el resumen JSON de un módulo (por defecto, el de ai-criterio); devuelve null si no se puede descargar o no valida.
      function cargarModuloJson(ruta) {
        const url = ruta || 'modulos/ai-criterio/modulo.json';
        if (!puedeDescargarJson()) {
          return Promise.resolve(null);
        }
        return fetch(url, { credentials: 'same-origin' })
          .then(function (respuesta) { return respuesta.ok ? respuesta.json() : null; })
          .then(function (datos) {
            if (!datos) { return null; }
            const validacion = validarResumen(datos);
            if (!validacion.valido) {
              if (typeof console !== 'undefined' && console.warn) {
                console.warn(textoContenido('bytecargadormodulo-modulo-json-no-valido'), validacion.errores);
              }
              return null;
            }
            return datos;
          })
          .catch(function () { return null; });
      }

      // Aplica sobre la lista de misiones el tipo de actividad y el estado de migración que trae el índice JSON; devuelve cuántas misiones ha tocado.
      function aplicarIndiceSobreLista(indice, lista) {
        if (!indice || !Array.isArray(indice.misiones) || !Array.isArray(lista)) {
          return 0;
        }
        const porNumero = Object.create(null);
        indice.misiones.forEach(function (m) {
          if (m && m.numero) { porNumero[m.numero] = m; }
        });
        let tocadas = 0;
        lista.forEach(function (mision) {
          const meta = porNumero[mision.numero];
          if (!meta) { return; }
          if (meta.tipoActividad && meta.tipoActividad !== 'pendiente-migracion') {
            mision.tipoActividad = meta.tipoActividad;
          }
          if (meta.estadoMigracion) {
            mision.estadoMigracion = meta.estadoMigracion;
          }
          tocadas += 1;
        });
        return tocadas;
      }

      // Descarga el índice de misiones del módulo y lo aplica sobre listaMisiones; devuelve cuántas misiones ha tocado, o 0 si no se puede.
      function intentarAplicarIndiceDelModulo() {
        if (!puedeDescargarJson() || typeof listaMisiones === 'undefined') {
          return Promise.resolve(0);
        }
        return fetch('modulos/ai-criterio/datos/misiones/indice.json', { credentials: 'same-origin' })
          .then(function (respuesta) { return respuesta.ok ? respuesta.json() : null; })
          .then(function (indice) {
            if (!indice) { return 0; }
            return aplicarIndiceSobreLista(indice, listaMisiones);
          })
          .catch(function () { return 0; });
      }

      /** Lee ?teoria= de la URL */
      function fuenteDesdeUrl() {
        try {
          const parametros = new URLSearchParams(window.location.search || '');
          const valor = (parametros.get('teoria') || '').toLowerCase();
          return FUENTES_VALIDAS[valor] ? valor : null;
        } catch (error) {
          return null;
        }
      }

      /**
       * Fuente activa: html | json | auto
       * Prioridad: URL → localStorage → html
       */
      function obtenerFuenteTeoria() {
        const desdeUrl = fuenteDesdeUrl();
        if (desdeUrl) { return desdeUrl; }
        try {
          const guardada = localStorage.getItem(CLAVE_FUENTE_TEORIA);
          if (guardada && FUENTES_VALIDAS[guardada]) { return guardada; }
        } catch (error) { /* sin localStorage */ }
        return 'html';
      }

      /**
       * Guarda la preferencia (html|json|auto). No reconstruye vistas por sí sola.
       */
      function fijarFuenteTeoria(modo, opciones) {
        const valor = String(modo || '').toLowerCase();
        if (!FUENTES_VALIDAS[valor]) {
          throw new Error(textoContenido('fuente-no-valida-usa-html-json-o'));
        }
        try {
          localStorage.setItem(CLAVE_FUENTE_TEORIA, valor);
        } catch (error) { /* ignorar */ }
        if (opciones && opciones.vaciarMemoria) {
          Object.keys(teoriaJsonEnMemoria).forEach(function (clave) { delete teoriaJsonEnMemoria[clave]; });
        }
        return valor;
      }

      // Escapa &, <, > y las comillas dobles para insertar texto en HTML sin que se interprete como marcas.
      function escaparHtml(texto) {
        return String(texto)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      /**
       * Convierte el JSON de una misión en HTML seguro para .teoria-contenido
       */
      function htmlTeoriaDesdeJson(datos) {
        if (!datos || !datos.teoria) { return null; }
        const t = datos.teoria;
        const partes = [textoContenido('trozo-div-class-teoria-desde-json-data-origen-json')];

        if (t.titulo) {
          partes.push('<h2>' + escaparHtml(t.titulo) + '</h2>');
        }
        if (Array.isArray(t.bloques)) {
          t.bloques.forEach(function (bloque) {
            if (bloque.titulo) {
              partes.push('<h3>' + escaparHtml(bloque.titulo) + '</h3>');
            }
            if (bloque.texto) {
              partes.push('<p>' + escaparHtml(bloque.texto) + '</p>');
            }
          });
        }
        if (t.textoPlano) {
          String(t.textoPlano).split(/\n\n+/).forEach(function (parrafo) {
            const limpio = parrafo.trim();
            if (!limpio) { return; }
            partes.push('<p>' + escaparHtml(limpio).replace(/\n/g, '<br>') + '</p>');
          });
        }
        if (t.cierre) {
          partes.push('<p>' + escaparHtml(t.cierre) + '</p>');
        }
        if (Array.isArray(t.puede) && t.puede.length) {
          partes.push(textoContenido('si-puede'));
          t.puede.forEach(function (elemento) {
            partes.push('<li>' + escaparHtml(elemento) + '</li>');
          });
          partes.push('</ul>');
        }
        if (Array.isArray(t.noPuede) && t.noPuede.length) {
          partes.push(textoContenido('no-puede'));
          t.noPuede.forEach(function (elemento) {
            partes.push('<li>' + escaparHtml(elemento) + '</li>');
          });
          partes.push('</ul>');
        }
        // teoria.nota es metadato interno de generación: nunca se muestra al alumnado.
        partes.push('</div>');
        const html = partes.join('');
        // Si solo quedó el envoltorio vacío, sin contenido útil
        if (html.indexOf('<p>') < 0 && html.indexOf('<li>') < 0 && html.indexOf('<h') < 0) {
          return null;
        }
        return html;
      }

      // Devuelve la ruta del JSON de teoría de una misión, con el número a dos cifras.
      function rutaMisionJson(numero) {
        const n = Number(numero);
        const id = (n < 10 ? '0' : '') + n;
        return 'modulos/ai-criterio/datos/misiones/mision-' + id + '.json';
      }

      // Devuelve la teoría JSON ya precargada de una misión, o null si aún no está en memoria.
      function obtenerTeoriaJsonEnMemoria(numero) {
        return teoriaJsonEnMemoria[numero] || null;
      }

      /**
       * Precarga las 42 teorías JSON (o las de listaMisiones).
       * @returns {Promise<number>} cuántas se cargaron bien
       */
      function precargarTeoriasJson(forzar) {
        if (!puedeDescargarJson()) {
          return Promise.resolve(0);
        }
        if (!forzar && Object.keys(teoriaJsonEnMemoria).length >= 20) {
          return Promise.resolve(Object.keys(teoriaJsonEnMemoria).length);
        }
        const numeros = [];
        if (typeof listaMisiones !== 'undefined' && Array.isArray(listaMisiones)) {
          listaMisiones.forEach(function (m) { numeros.push(m.numero); });
        } else {
          for (let i = 1; i <= 42; i++) { numeros.push(i); }
        }
        const promesas = numeros.map(function (numero) {
          return fetch(rutaMisionJson(numero), { credentials: 'same-origin' })
            .then(function (respuesta) { return respuesta.ok ? respuesta.json() : null; })
            .then(function (datos) {
              if (datos) {
                teoriaJsonEnMemoria[numero] = datos;
                return 1;
              }
              return 0;
            })
            .catch(function () { return 0; });
        });
        return Promise.all(promesas).then(function (resultados) {
          return resultados.reduce(function (a, b) { return a + b; }, 0);
        });
      }

      /**
       * HTML de teoría para una misión según el activador.
       * @param {object} mision  elemento de listaMisiones (con .explicacion HTML)
       * @returns {Object} objeto con html (string) y origen (html o json)
       */
      function resolverHtmlTeoria(mision) {
        const fuente = obtenerFuenteTeoria();
        const htmlDeRespaldo = mision && mision.explicacion ? mision.explicacion : '';

        if (fuente === 'html') {
          return { html: htmlDeRespaldo, origen: 'html' };
        }

        const datos = mision ? teoriaJsonEnMemoria[mision.numero] : null;
        const htmlJson = htmlTeoriaDesdeJson(datos);
        if (htmlJson) {
          return { html: htmlJson, origen: 'json' };
        }

        // json sin datos o auto sin éxito → HTML
        return { html: htmlDeRespaldo, origen: 'html' };
      }

      // Indica si la fuente de teoría activa (json o auto) necesita precargar las teorías JSON antes de pintar.
      function necesitaPrecargaJson() {
        const fuente = obtenerFuenteTeoria();
        return fuente === 'json' || fuente === 'auto';
      }

      return {
        CLAVE_FUENTE_TEORIA: CLAVE_FUENTE_TEORIA,
        describirEsquema: describirEsquema,
        validarResumen: validarResumen,
        cargarModuloJson: cargarModuloJson,
        aplicarIndiceSobreLista: aplicarIndiceSobreLista,
        intentarAplicarIndiceDelModulo: intentarAplicarIndiceDelModulo,
        obtenerFuenteTeoria: obtenerFuenteTeoria,
        fijarFuenteTeoria: fijarFuenteTeoria,
        htmlTeoriaDesdeJson: htmlTeoriaDesdeJson,
        precargarTeoriasJson: precargarTeoriasJson,
        obtenerTeoriaJsonEnMemoria: obtenerTeoriaJsonEnMemoria,
        resolverHtmlTeoria: resolverHtmlTeoria,
        necesitaPrecargaJson: necesitaPrecargaJson
      };
    })();
