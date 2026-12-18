    /* =====================================================================
       Interfaz de usuario compartida (ayudas de DOM)
       --------------------------------------------------------------------
       Funciones reutilizables para construir controles accesibles.
       El texto visible se asigna siempre con textContent (nunca innerHTML)
       para no interpretar HTML procedente de datos.
       Cargar ANTES de js_herramientas.js y js_modulo_ai_herramientas.js.
       ===================================================================== */

    /**
     * Crea un elemento HTML con clase opcional y texto seguro.
     * @param {string} etiqueta Nombre de la etiqueta (p. ej. «div», «p»).
     * @param {string} [clase] Clase CSS.
     * @param {string} [texto] Texto visible (se aplica con textContent).
     * @returns {HTMLElement}
     */
    function crearNodo(etiqueta, clase, texto) {
      const nodo = document.createElement(etiqueta);
      if (clase) { nodo.className = clase; }
      if (texto !== undefined && texto !== null) { nodo.textContent = texto; }
      return nodo;
    }

    /**
     * Crea un botón con estilo del proyecto y un manejador de clic.
     * @param {string} texto Rótulo del botón.
     * @param {string} clase Clases CSS adicionales (p. ej. «boton-primario»).
     * @param {Function} alPulsar Función al hacer clic.
     * @returns {HTMLButtonElement}
     */
    function crearBoton(texto, clase, alPulsar) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'boton ' + clase;
      boton.textContent = texto;
      boton.addEventListener('click', alPulsar);
      return boton;
    }

    /**
     * Campo de texto multilínea con etiqueta asociada (máx. 3000 caracteres).
     * @returns {Object} objeto con caja (HTMLElement) y area (HTMLTextAreaElement)
     */
    function crearCampoDeTexto(identificador, etiqueta, filas) {
      const caja = crearNodo('div', 'campo-herramienta');
      const rotulo = crearNodo('label', 'etiqueta-herramienta', etiqueta);
      rotulo.setAttribute('for', identificador);
      const area = document.createElement('textarea');
      area.id = identificador;
      area.className = 'campo-area';
      area.rows = filas || 6;
      area.maxLength = 3000;
      area.setAttribute('autocomplete', 'off');
      area.setAttribute('spellcheck', 'false');
      caja.appendChild(rotulo);
      caja.appendChild(area);
      return { caja: caja, area: area };
    }

    /**
     * Zona de resultado con aria-live para lectores de pantalla.
     * @returns {HTMLElement}
     */
    function crearZonaDeResultado() {
      const zona = crearNodo('div', 'resultado-herramienta');
      zona.setAttribute('role', 'region');
      zona.setAttribute('aria-label', 'Resultado');
      zona.setAttribute('aria-live', 'polite');
      return zona;
    }

    /**
     * Muestra una zona de resultado ya pintada: la desplaza hasta dejarla
     * visible (sin animación si se prefiere menos movimiento). La zona ya
     * es visible en cuanto tiene contenido (CSS :empty), así que esto solo
     * acerca la vista a lo que se acaba de pintar.
     * @param {HTMLElement} zona Zona de resultado recién pintada.
     */
    function mostrarResultado(zona) {
      zona.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth', block: 'nearest' });
    }

    /**
     * Aviso de error breve para herramientas.
     * @param {string} texto
     * @returns {HTMLElement}
     */
    function crearAvisoDeHerramienta(texto) {
      return crearNodo('p', textoContenido('retroalimentacion-retroalimentacion-mal'), texto);
    }

    /**
     * Mensaje de retroalimentación (acierto o error) con clases del diseño.
     * @param {string} texto
     * @param {boolean} esCorrecto
     * @returns {HTMLElement}
     */
    function crearMensajeDeRetroalimentacion(texto, esCorrecto) {
      const clase = esCorrecto
        ? textoContenido('retroalimentacion-retroalimentacion-bien')
        : textoContenido('retroalimentacion-retroalimentacion-mal');
      return crearNodo('p', clase, texto);
    }

    /**
     * Tarjeta informativa sencilla (título + párrafo), usada en laboratorios AI y ayudas.
     * @param {string} titulo
     * @param {string} cuerpo
     * @returns {HTMLElement}
     */
    function crearTarjetaInformativa(titulo, cuerpo) {
      const tarjeta = crearNodo('article', 'tarjeta-familia-ai');
      if (titulo) { tarjeta.appendChild(crearNodo('h4', '', titulo)); }
      if (cuerpo) { tarjeta.appendChild(crearNodo('p', '', cuerpo)); }
      return tarjeta;
    }

    /**
     * Lista HTML a partir de un array de cadenas (solo textContent).
     * @param {string[]} elementos
     * @param {string} [claseLista]
     * @returns {HTMLUListElement}
     */
    function crearListaDeTextos(elementos, claseLista) {
      const lista = crearNodo('ul', claseLista || 'lista-simple');
      (elementos || []).forEach(function (texto) {
        const elemento = document.createElement('li');
        elemento.textContent = texto;
        lista.appendChild(elemento);
      });
      return lista;
    }

    /**
     * Atajo de document.getElementById.
     * @param {string} identificador
     * @returns {HTMLElement|null}
     */
    function porId(identificador) {
      return document.getElementById(identificador);
    }

    /**
     * Abre un <dialog> en modo modal (con respaldo si no hay showModal).
     * @param {string} identificador
     */
    function abrirDialogo(identificador) {
      const dialogo = porId(identificador);
      if (!dialogo || dialogo.open) { return; }
      if (typeof dialogo.showModal === 'function') {
        dialogo.showModal();
      } else {
        dialogo.setAttribute('open', '');
      }
    }

    /**
     * Cierra un <dialog>.
     * @param {string} identificador
     */
    function cerrarDialogo(identificador) {
      const dialogo = porId(identificador);
      if (!dialogo) { return; }
      if (typeof dialogo.close === 'function') {
        dialogo.close();
      } else {
        dialogo.removeAttribute('open');
      }
    }

    /**
     * Vacía un contenedor de forma segura (sin innerHTML con datos externos).
     * @param {HTMLElement} contenedor
     */
    function vaciarContenedor(contenedor) {
      if (!contenedor) { return; }
      while (contenedor.firstChild) {
        contenedor.removeChild(contenedor.firstChild);
      }
    }

