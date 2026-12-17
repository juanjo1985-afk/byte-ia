    /* =====================================================================
       NÚCLEO DE MÓDULOS DE CONOCIMIENTO
       --------------------------------------------------------------------
       El motor de Byte (navegación, misiones, chat, diploma, exámenes de
       bloque, herramientas) es reutilizable. Cada área de conocimiento se
       registra como un «módulo» con su propio temario, glosario, etapas,
       exámenes y textos de diploma.

       Módulo por defecto: «ai-criterio» (Byte IA Academy, 1.º ESO).
       Para otro temario: registrar otro módulo y activarlo antes de pintar
       la interfaz (ver modulos/README.md).
       ===================================================================== */

    const ByteModulos = (function () {
      const registro = Object.create(null);
      let identificadorActivo = null;

      /**
       * Registra un módulo de conocimiento.
       * @param {object} modulo                     Datos del módulo a registrar
       * @param {string} modulo.id                Identificador estable (ej. «ai-criterio»)
       * @param {string} modulo.nombre            Nombre visible
       * @param {string} [modulo.descripcion]
       * @param {string} [modulo.version]
       * @param {string} [modulo.claveAlmacen]    Prefijo/clave de localStorage (perfiles de este módulo)
       * @param {string} [modulo.claveTema]
       * @param {number} modulo.totalMisiones
       * @param {number} [modulo.estrellasPorMision=3]
       * @param {object[]} modulo.etapas          listaEtapas
       * @param {object[]} modulo.misiones        listaMisiones
       * @param {object[]} [modulo.glosario]
       * @param {object}   [modulo.examenes]      datos de exámenes de bloque / banco
       * @param {object}   [modulo.diploma]       textos e insignias extra del diploma
       * @param {object}   [modulo.meta]          cualquier otra configuración (fecha de revisión de herramientas…)
       */
      function registrar(modulo) {
        if (!modulo || !modulo.id) {
          throw new Error(textoContenido('bytemodulos-registrar-falta-modulo-id'));
        }
        if (!Array.isArray(modulo.misiones) || !Array.isArray(modulo.etapas)) {
          throw new Error(textoContenido('bytemodulos-registrar') + modulo.id + textoContenido('hacen-falta-etapas-y-misiones'));
        }
        const copia = modulo;
        copia.estrellasPorMision = modulo.estrellasPorMision || 3;
        copia.totalMisiones = modulo.totalMisiones || modulo.misiones.length;
        copia.totalEstrellas = copia.totalMisiones * copia.estrellasPorMision;
        copia.glosario = modulo.glosario || [];
        copia.examenes = modulo.examenes || null;
        copia.diploma = modulo.diploma || {};
        copia.meta = modulo.meta || {};
        copia.familia = modulo.familia || (String(modulo.id || '').indexOf('ai-') === 0 ? 'AI' : 'OTRA');
        registro[modulo.id] = copia;
        if (!identificadorActivo) {
          identificadorActivo = modulo.id;
        }
        return copia;
      }

      // Activa un módulo registrado por su identificador y expone sus datos al motor; lanza un error si no existe.
      function activar(id) {
        if (!registro[id]) {
          throw new Error(textoContenido('bytemodulos-activar-no-existe-el-modulo') + id + '»');
        }
        identificadorActivo = id;
        aplicarGlobales();
        return registro[id];
      }

      // Devuelve el módulo activo, o null si aún no se ha activado ninguno.
      function activo() {
        return identificadorActivo ? registro[identificadorActivo] : null;
      }

      // Devuelve los identificadores de los módulos registrados.
      function listar() {
        return Object.keys(registro);
      }

      /** Expone en el ámbito del juego las constantes y listas que el motor ya usa. */
      function aplicarGlobales() {
        const m = activo();
        if (!m) { return; }
        // Estas variables viven en el mismo script ensamblado (var/let del cierre de la página).
        // Se reasignan solo si ya existen como bindings del motor; si no, se dejan en window.
        try {
          if (typeof TOTAL_MISIONES !== 'undefined') { /* reasignación vía objeto motor */ }
        } catch (e) { /* no pasa nada */ }

        window.BYTE_MODULO_ACTIVO = m;
        window.ByteModuloActivo = m;

        // API estable para el motor y para pruebas
        window.BYTE_TOTAL_MISIONES = m.totalMisiones;
        window.BYTE_ESTRELLAS_POR_MISION = m.estrellasPorMision;
        window.BYTE_TOTAL_ESTRELLAS = m.totalEstrellas;
        window.BYTE_LISTA_ETAPAS = m.etapas;
        window.BYTE_LISTA_MISIONES = m.misiones;
        window.BYTE_LISTA_GLOSARIO = m.glosario;
        window.BYTE_EXAMENES = m.examenes;
        window.BYTE_DIPLOMA = m.diploma;
        window.BYTE_CLAVE_ALMACEN = m.claveAlmacen || ('byte-modulo-' + m.id + '-perfiles');
        window.BYTE_NOMBRE_GUIA = (m.meta && m.meta.nombreGuia) || 'Byte';
      }

      return {
        registrar: registrar,
        activar: activar,
        activo: activo,
        listar: listar,
        aplicarGlobales: aplicarGlobales
      };
    })();

    // Compatibilidad: el motor histórico usa constantes; el cargador del módulo
    // ai-criterio las define y además se registra aquí al final de js_datos.js.
