    /* =====================================================================
       2. ESTADO, PERFILES GUARDADOS Y TEMA
       --------------------------------------------------------------------
       Persistencia solo en localStorage del navegador (sin cookies ni servidor).

       Claves (definidas en js_datos.js / módulo activo):
         CLAVE_ALMACEN      → perfiles v3 actuales (p. ej. chispa-ia-perfiles-v3)
         CLAVE_ALMACEN_V2   → migración desde 7 misiones
         CLAVE_ALMACEN_V1   → migración desde un solo usuario
         CLAVE_TEMA         → tema claro/oscuro

       Forma de «almacen» en JSON:
         { version: 4, ajustes: { desbloquearTodo: boolean }, perfiles: Perfil[] }

       Forma de un Perfil (campos principales):
         id, nombre, avatar, nivelAvatarVisto, repaso, nombreDiploma,
         sonido, vibracion, voz, racha { ultimoDia, descanso, dias, mejor },
         recordRapido, estrellasPorMision[], completadas[],
         examenes, examenEnCurso, actividadEnCurso

       En «repaso», por término del glosario se guarda { a, f, u }:
         a = aciertos seguidos, f = fallos, u = último día (AAAA-MM-DD).
         Esas letras cortas se mantienen por compatibilidad con datos ya guardados;
         no renombrar sin migrar a todos los dispositivos del alumnado.

       No cambiar CLAVE_ALMACEN ni el significado de los campos sin un plan de migración:
       se perdería el progreso de quien ya usa la web.
       ===================================================================== */

    // Todos los perfiles y ajustes guardados en este dispositivo
    let almacen = { version: 4, ajustes: { desbloquearTodo: false }, perfiles: [] };

    // Perfil que está jugando ahora (null si todavía no se ha elegido ninguno)
    let estadoJuego = null;

    // Examen de bloque que se está haciendo ahora (null si no hay ninguno)
    let examenActual = null;

    // Crea un identificador único para un perfil: una «p» seguida de la hora actual y de un número aleatorio, los dos en base 36.
    function generarIdentificador() {
      return 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1000000).toString(36);
    }

    // Comprueba que el identificador sea un texto de 1 a 40 caracteres con solo letras, números, guion o guion bajo.
    function identificadorValido(texto) {
      return typeof texto === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(texto);
    }

    // Convierte un valor en un número entero y lo limita al intervalo [mínimo, máximo]; si no es un número, cuenta como 0.
    function acotarEntero(valor, minimo, maximo) {
      const numero = Math.round(Number(valor) || 0);
      return Math.max(minimo, Math.min(maximo, numero));
    }

    // El repaso guarda, por cada término del glosario, los aciertos seguidos, los fallos y el último día; todo lo demás se descarta
    function normalizarRepaso(valor) {
      const resultado = {};
      if (!valor || typeof valor !== 'object' || Array.isArray(valor)) { return resultado; }
      listaGlosario.forEach(function (entrada) {
        const identificador = identificadorDeTermino(entrada);
        const registro = Object.prototype.hasOwnProperty.call(valor, identificador) ? valor[identificador] : null;
        if (registro && typeof registro === 'object') {
          resultado[identificador] = {
            a: acotarEntero(registro.a, 0, 99),
            f: acotarEntero(registro.f, 0, 99),
            u: (typeof registro.u === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(registro.u)) ? registro.u : ''
          };
        }
      });
      return resultado;
    }

    // Fecha local en formato AAAA-MM-DD
    function fechaLocalIso(fecha) {
      const dia = fecha || new Date();
      return dia.getFullYear() + '-' + String(dia.getMonth() + 1).padStart(2, '0') + '-' + String(dia.getDate()).padStart(2, '0');
    }

    // Devuelve la fecha de ayer con el formato AAAA-MM-DD (hora local).
    function diaAnteriorIso() {
      const ayer = new Date();
      ayer.setDate(ayer.getDate() - 1);
      return fechaLocalIso(ayer);
    }

    // Devuelve la fecha de anteayer con el formato AAAA-MM-DD (hora local).
    function anteayerIso() {
      const antes = new Date();
      antes.setDate(antes.getDate() - 2);
      return fechaLocalIso(antes);
    }

    // Un día de descanso por semana: si se salta un solo día, la racha sigue; después hay que esperar 7 días para volver a usarlo
    function descansoDisponible(racha) {
      return !racha.descanso || diasDesde(racha.descanso) >= 7;
    }

    // Días seguidos jugando el reto del día (con un día de descanso por semana)
    function rachaDeDias(perfil) {
      const racha = perfil.racha;
      if (racha.ultimoDia === fechaLocalIso() || racha.ultimoDia === diaAnteriorIso()) { return racha.dias; }
      if (racha.ultimoDia === anteayerIso() && descansoDisponible(racha)) { return racha.dias; }
      return 0;
    }

    // Indica si el perfil activo ya ha jugado hoy el reto del día.
    function retoDelDiaHecho() {
      return Boolean(estadoJuego) && estadoJuego.racha.ultimoDia === fechaLocalIso();
    }

    // Anota que hoy se ha jugado el reto del día y actualiza la racha: suma 1 si se jugó ayer (o anteayer, si el descanso está libre) y, si no, empieza de
    // nuevo.
    function registrarRetoDelDia() {
      const hoy = fechaLocalIso();
      const racha = estadoJuego.racha;
      if (racha.ultimoDia !== hoy) {
        if (racha.ultimoDia === diaAnteriorIso()) {
          racha.dias += 1;
        } else if (racha.ultimoDia === anteayerIso() && descansoDisponible(racha)) {
          racha.dias += 1;
          racha.descanso = diaAnteriorIso();
        } else {
          racha.dias = 1;
        }
        racha.ultimoDia = hoy;
        racha.mejor = Math.max(racha.mejor, racha.dias);
        guardarProgreso();
      }
    }

    // Normaliza los resultados de los exámenes de bloque de un perfil: por etapa, si está aprobado, el mejor resultado, los intentos y si se aprobó «por herencia».
    // Un perfil anterior a los exámenes (sin este dato) conserva lo que ya tenía: cada etapa que ya había completado cuenta como superada. A partir de ahí, los
    // exámenes se exigen con normalidad. Un perfil nuevo empieza con el dato vacío (un objeto), así que no hereda nada.
    function normalizarExamenes(valor, completadas) {
      const resultado = {};
      const hayRegistros = Boolean(valor) && typeof valor === 'object' && !Array.isArray(valor);
      listaEtapas.forEach(function (etapa) {
        const clave = String(etapa.numero);
        const registro = (hayRegistros && Object.prototype.hasOwnProperty.call(valor, clave)) ? valor[clave] : null;
        if (registro && typeof registro === 'object') {
          resultado[clave] = {
            aprobado: Boolean(registro.aprobado),
            mejor: acotarEntero(registro.mejor, 0, PREGUNTAS_POR_EXAMEN),
            ultimo: acotarEntero(registro.ultimo, 0, PREGUNTAS_POR_EXAMEN),
            intentos: acotarEntero(registro.intentos, 0, 999),
            heredado: Boolean(registro.heredado),
            ultimoDia: (typeof registro.ultimoDia === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(registro.ultimoDia)) ? registro.ultimoDia : ''
          };
        } else if (!hayRegistros && etapa.misiones.every(function (numeroMision) { return completadas[numeroMision - 1]; })) {
          resultado[clave] = { aprobado: true, mejor: 0, ultimo: 0, intentos: 0, heredado: true, ultimoDia: '' };
        }
      });
      return resultado;
    }

    // Normaliza el examen que se ha empezado y no se ha terminado: etapa, semilla (con ella se vuelven a sacar las mismas preguntas), respuestas elegidas
    // hasta ahora, pregunta en la que se estaba y día en que se empezó. Si los datos no sirven, no hay examen a medias (null).
    function normalizarExamenEnCurso(valor) {
      if (!valor || typeof valor !== 'object' || Array.isArray(valor)) { return null; }
      const etapa = Math.round(Number(valor.etapa));
      if (!(etapa >= 1 && etapa <= listaEtapas.length) || typeof valor.dia !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor.dia)) { return null; }
      const elegidas = (Array.isArray(valor.elegidas) ? valor.elegidas : []).slice(0, PREGUNTAS_POR_EXAMEN).map(function (posicion) {
        const numero = Math.round(Number(posicion));
        return (numero >= 0 && numero <= 3) ? numero : -1;
      });
      while (elegidas.length < PREGUNTAS_POR_EXAMEN) { elegidas.push(-1); }
      return { etapa: etapa, semilla: (Number(valor.semilla) || 0) >>> 0, elegidas: elegidas, indice: acotarEntero(valor.indice, 0, PREGUNTAS_POR_EXAMEN - 1), dia: valor.dia };
    }

    // Normaliza el avance a medias de una actividad (misión, ronda en la que iba, aciertos, semilla de barajado, fallos seguidos y día).
    // Cualquier dato raro (tipo equivocado, fuera de rango, texto enorme o claves peligrosas) hace que no haya avance guardado (null).
    function normalizarActividadEnCurso(valor) {
      if (!valor || typeof valor !== 'object' || Array.isArray(valor)) { return null; }
      const mision = Math.round(Number(valor.mision));
      const indice = Math.round(Number(valor.indice));
      const aciertos = Math.round(Number(valor.aciertos));
      const fallos = Math.round(Number(valor.fallosSeguidos));
      if (!(mision >= 1 && mision <= TOTAL_MISIONES) || !(indice >= 0 && indice <= 49) || !(aciertos >= 0 && aciertos <= indice)) { return null; }
      if (typeof valor.dia !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor.dia)) { return null; }
      return { mision: mision, indice: indice, aciertos: aciertos, semilla: (Number(valor.semilla) || 0) >>> 0,
        fallosSeguidos: (fallos >= 0 && fallos <= 49) ? fallos : 0, dia: valor.dia };
    }

    // Convierte unos datos cualquiera (guardados o importados) en un perfil válido, o null si no sirven
    function normalizarPerfil(datos) {
      if (!datos || typeof datos !== 'object') { return null; }
      const nombre = typeof datos.nombre === 'string' ? datos.nombre.replace(/\s+/g, ' ').trim().slice(0, 20) : '';
      if (!nombre) { return null; }

      const datosRacha = (datos.racha && typeof datos.racha === 'object') ? datos.racha : {};
      const perfil = {
        id: identificadorValido(datos.id) ? datos.id : generarIdentificador(),
        nombre: nombre,
        avatar: resolverIdentificadorAvatar(datos.avatar),
        nivelAvatarVisto: Math.max(1, acotarEntero(datos.nivelAvatarVisto, 1, 5)),
        repaso: normalizarRepaso(datos.repaso),
        nombreDiploma: limpiarNombreDiploma(datos.nombreDiploma),
        sonido: Boolean(datos.sonido),
        vibracion: Boolean(datos.vibracion),
        voz: Boolean(datos.voz),
        racha: {
          ultimoDia: /^\d{4}-\d{2}-\d{2}$/.test(datosRacha.ultimoDia) ? datosRacha.ultimoDia : '',
          descanso: /^\d{4}-\d{2}-\d{2}$/.test(datosRacha.descanso) ? datosRacha.descanso : '',
          dias: acotarEntero(datosRacha.dias, 0, 9999),
          mejor: acotarEntero(datosRacha.mejor, 0, 9999)
        },
        recordRapido: acotarEntero(datos.recordRapido, 0, 999),
        estrellasPorMision: [],
        completadas: []
      };

      for (let posicion = 0; posicion < TOTAL_MISIONES; posicion++) {
        // Cada valor se convierte en entero (0 si no es un número) para que un dato guardado y alterado no cause problemas.
        const estrellas = Array.isArray(datos.estrellasPorMision) ? Math.round(Number(datos.estrellasPorMision[posicion]) || 0) : 0;
        perfil.estrellasPorMision.push(Math.max(0, Math.min(ESTRELLAS_POR_MISION, estrellas)));
        perfil.completadas.push(Array.isArray(datos.completadas) ? Boolean(datos.completadas[posicion]) : false);
      }
      // Los exámenes se normalizan al final porque dependen de qué misiones están completadas
      perfil.examenes = normalizarExamenes(datos.examenes, perfil.completadas);
      perfil.examenEnCurso = normalizarExamenEnCurso(datos.examenEnCurso);
      perfil.actividadEnCurso = normalizarActividadEnCurso(datos.actividadEnCurso);
      return perfil;
    }


    // Migración 41 → 42 misiones (17 dic 2026): la antigua misión 5 se partió en dos
    // (nuevas 5 y 6) y las antiguas 6–41 pasan a 7–42. Un perfil guardado con la
    // versión 3 (o sin versión) y arrays de 41 posiciones se reubica sin perder
    // progreso: quien completó la antigua 5 ya hizo la teoría y la actividad de
    // ambas mitades, así que completada y estrellas se duplican en 5 y 6. La
    // actividad a medias de la antigua 5 (clasificar mensajes) pasa a la 6.
    function migrarPerfil41a42(datos, versionAlmacen) {
      if (!datos || typeof datos !== 'object') { return datos; }
      const longitud = Math.max(
        Array.isArray(datos.estrellasPorMision) ? datos.estrellasPorMision.length : 0,
        Array.isArray(datos.completadas) ? datos.completadas.length : 0);
      if (Number(versionAlmacen) >= 4 || longitud !== 41) { return datos; }
      // Reubica una lista de 41 posiciones en las 42 actuales duplicando la antigua 5.
      const reubicar = function (lista, relleno) {
        const nueva = new Array(TOTAL_MISIONES).fill(relleno);
        for (let posicion = 0; posicion < 41; posicion++) {
          const valor = Array.isArray(lista) ? lista[posicion] : relleno;
          if (posicion < 4) { nueva[posicion] = valor; }
          else if (posicion === 4) { nueva[4] = valor; nueva[5] = valor; }
          else { nueva[posicion + 1] = valor; }
        }
        return nueva;
      };
      const migrado = Object.assign({}, datos, {
        estrellasPorMision: reubicar(datos.estrellasPorMision, 0),
        completadas: reubicar(datos.completadas, false)
      });
      if (datos.actividadEnCurso && typeof datos.actividadEnCurso === 'object') {
        const mision = Math.round(Number(datos.actividadEnCurso.mision));
        if (mision >= 5 && mision <= 41) {
          migrado.actividadEnCurso = Object.assign({}, datos.actividadEnCurso, { mision: mision + 1 });
        }
      }
      return migrado;
    }

    // Pasa un perfil de una versión antigua a la actual. «correspondencia» dice dónde va cada misión antigua
    function convertirPerfilAntiguo(datos, correspondencia) {
      if (!datos || typeof datos !== 'object') { return null; }
      const nuevo = {
        id: datos.id, nombre: datos.nombre, avatar: datos.avatar, nombreDiploma: datos.nombreDiploma,
        estrellasPorMision: new Array(TOTAL_MISIONES).fill(0),
        completadas: new Array(TOTAL_MISIONES).fill(false)
      };
      correspondencia.forEach(function (destino, origen) {
        if (Array.isArray(datos.estrellasPorMision)) { nuevo.estrellasPorMision[destino] = Number(datos.estrellasPorMision[origen]) || 0; }
        if (Array.isArray(datos.completadas)) { nuevo.completadas[destino] = Boolean(datos.completadas[origen]); }
      });
      return normalizarPerfil(nuevo);
    }

    // Lee los perfiles guardados (si el navegador no lo permite, se juega igualmente sin guardar)
    function cargarProgreso() {
      borrarCopiasCorruptasCaducadas();
      try {
        const textoActual = localStorage.getItem(CLAVE_ALMACEN);
        if (textoActual) {
          let datos = null;
          try {
            datos = JSON.parse(textoActual);
          } catch (errorCorrupto) {
            apartarCopiaCorrupta(CLAVE_ALMACEN, textoActual);
          }
          if (datos) {
            if (Array.isArray(datos.perfiles)) {
              almacen.perfiles = datos.perfiles.map(function (perfil) { return normalizarPerfil(migrarPerfil41a42(perfil, datos.version)); }).filter(Boolean).slice(0, MAXIMO_PERFILES);
            }
            almacen.ajustes.desbloquearTodo = Boolean(datos.ajustes && datos.ajustes.desbloquearTodo);
            return;
          }
        }

        // Migración desde la versión de 7 misiones (sesgos, vida diaria y decisiones pasan a las misiones 10, 11 y 12)
        const textoV2 = localStorage.getItem(CLAVE_ALMACEN_V2);
        if (textoV2) {
          const datosV2 = JSON.parse(textoV2);
          if (datosV2 && Array.isArray(datosV2.perfiles)) {
            almacen.perfiles = datosV2.perfiles
              .map(function (perfil) { return convertirPerfilAntiguo(perfil, [0, 1, 2, 3, 9, 11, 12]); })
              .filter(Boolean).slice(0, MAXIMO_PERFILES);
            guardarProgreso();
          }
          return;
        }

        // Migración desde la versión de un solo usuario
        const textoV1 = localStorage.getItem(CLAVE_ALMACEN_V1);
        if (textoV1) {
          const datosV1 = JSON.parse(textoV1);
          const nombreAntiguo = (datosV1 && typeof datosV1.nombre === 'string' && datosV1.nombre.trim()) || 'Alumno';
          const perfilMigrado = convertirPerfilAntiguo({
            nombre: nombreAntiguo, nombreDiploma: nombreAntiguo,
            estrellasPorMision: datosV1.estrellasPorMision, completadas: datosV1.completadas
          }, [0, 1, 2, 3]);
          almacen.perfiles.push(perfilMigrado);
          guardarProgreso();
        }
      } catch (error) {
        /* Sin almacenamiento disponible: el juego funciona igualmente */
      }
    }

    // Escudo de privacidad: devuelve el motivo por el que un nombre de perfil no vale (apellidos, números largos, correos o símbolos raros) o '' si vale.
    // Lo usan la creación de perfiles y la importación de archivos, para que ningún camino se salte las mismas reglas.
    function motivoDeNombreNoValido(nombre) {
      if (nombre.split(' ').length >= 3) { return textoContenido('escudo-de-privacidad-escribe-solo-tu-nombre-2'); }
      // Correos, teléfonos (también con espacios o guiones: «6 1 2 3 4 5 6 7 8») y números largos
      if (/\d{3,}|@/.test(nombre) || (nombre.match(/\d/g) || []).length >= 5) { return textoContenido('no-escribas-numeros-largos-telefonos-ni-correos'); }
      // Solo letras de cualquier idioma, números, emoticonos, espacios, punto, guion bajo, apóstrofo y guion.
      if (!/^[\p{L}\p{N}\p{Extended_Pictographic} ._'-]+$/u.test(nombre)) { return textoContenido('usa-solo-letras-numeros-y-espacios-en'); }
      return '';
    }

    // Nombre del diploma: dos palabras como máximo y sin correos, teléfonos ni números largos.
    // Si no pasa el escudo, se sustituye por vacío y el diploma usa el nombre del perfil (PRIV-05).
    function limpiarNombreDiploma(nombre) {
      const limpio = String(nombre || '').replace(/\s+/g, ' ').trim().slice(0, 30);
      if (!limpio) { return ''; }
      const motivo = motivoDeNombreNoValido(limpio);
      // motivoDeNombreNoValido rechaza 3+ palabras; para el diploma se admiten 2 (nombre y un apellido corto no: 2 palabras)
      return motivo === '' ? limpio : '';
    }

    // Nombre que llega de un archivo importado: si no cumple las reglas del escudo de privacidad, se sustituye por «Jugador».
    function limpiarNombreImportado(nombre) {
      const limpio = String(nombre || '').replace(/\s+/g, ' ').trim().slice(0, 20);
      return (limpio !== '' && motivoDeNombreNoValido(limpio) === '') ? limpio : 'Jugador';
    }

    let avisoAlmacenamientoMostrado = false;

    // Guarda todo el estado (perfiles y ajustes) en localStorage y devuelve si lo ha conseguido.
    // Si el navegador no lo permite (cuota, modo privado), avisa una sola vez sin bloquear (TEC-08).
    function guardarProgreso() {
      try {
        localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(almacen));
        if (avisoAlmacenamientoMostrado) {
          avisoAlmacenamientoMostrado = false;
          const avisoVisible = document.getElementById('aviso-sin-guardar');
          if (avisoVisible) { avisoVisible.remove(); }
        }
        return true;
      } catch (error) {
        if (!avisoAlmacenamientoMostrado) {
          avisoAlmacenamientoMostrado = true;
          const anuncio = document.getElementById('anuncio-guia');
          if (anuncio) { anuncio.textContent = textoContenido('aviso-sin-guardar'); }
          // Aviso visible y persistente (caso 4): el anuncio para lector de
          // pantalla no basta; queda en pantalla hasta que guardar funcione.
          const avisoVisible = document.createElement('p');
          avisoVisible.id = 'aviso-sin-guardar';
          avisoVisible.className = 'aviso-sin-guardar';
          avisoVisible.setAttribute('role', 'alert');
          avisoVisible.textContent = textoContenido('aviso-sin-guardar');
          document.body.appendChild(avisoVisible);
        }
        return false;
      }
    }

    // Días que se conserva una copia corrupta apartada para diagnóstico; después caduca sola (caso 22).
    const DIAS_CADUCIDAD_COPIA_CORRUPTA = 30;

    // Claves de las copias corruptas apartadas de los perfiles (versión actual y anteriores).
    function clavesCopiasCorruptas() {
      const prefijos = [CLAVE_ALMACEN, CLAVE_ALMACEN_V2, CLAVE_ALMACEN_V1].map(function (clave) { return clave + '-corrupto-'; });
      const claves = [];
      try {
        for (let indice = 0; indice < localStorage.length; indice++) {
          const clave = localStorage.key(indice);
          if (clave && prefijos.some(function (prefijo) { return clave.startsWith(prefijo); })) { claves.push(clave); }
        }
      } catch (error) { /* sin almacenamiento: no hay copias que borrar */ }
      return claves;
    }

    // Una copia caduca a los 30 días de su fecha; sin fecha válida también se retira.
    function copiaCorruptaCaducada(clave) {
      const fecha = clave.slice(clave.lastIndexOf('-corrupto-') + '-corrupto-'.length);
      const instante = Date.parse(fecha + 'T00:00:00Z');
      return !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(instante) ||
        Date.now() - instante > DIAS_CADUCIDAD_COPIA_CORRUPTA * 24 * 60 * 60 * 1000;
    }

    // Borra las copias corruptas caducadas; se llama al cargar el progreso.
    function borrarCopiasCorruptasCaducadas() {
      clavesCopiasCorruptas().filter(copiaCorruptaCaducada).forEach(function (clave) {
        try { localStorage.removeItem(clave); } catch (error) { /* sin almacenamiento */ }
      });
    }

    // Borra todas las copias corruptas de perfiles: al borrar perfiles no debe quedar ninguna (caso 22).
    function borrarCopiasCorruptas() {
      clavesCopiasCorruptas().forEach(function (clave) {
        try { localStorage.removeItem(clave); } catch (error) { /* sin almacenamiento */ }
      });
    }

    // Aparta una copia corrupta con fecha para poder diagnosticarla (TEC-08); caduca a los 30 días.
    function apartarCopiaCorrupta(clave, texto) {
      borrarCopiasCorruptasCaducadas();
      try {
        localStorage.setItem(clave + '-corrupto-' + fechaLocalIso(), texto);
        localStorage.removeItem(clave);
      } catch (error) { /* sin almacenamiento: no se puede apartar */ }
    }

    // ---------- Tema claro u oscuro ----------

    // Devuelve el tema que está aplicado en la página: «claro» u «oscuro».
    function temaActual() {
      return document.documentElement.getAttribute('data-tema') === 'claro' ? 'claro' : 'oscuro';
    }

    // Aplica el tema «claro» u «oscuro»: cambia el atributo de la página, el color de la barra del navegador y el texto accesible del botón, y lo guarda si
    // se indica.
    function aplicarTema(tema, guardar) {
      document.documentElement.setAttribute('data-tema', tema);
      const etiquetaColorTema = document.querySelector('meta[name="theme-color"]');
      if (etiquetaColorTema) { etiquetaColorTema.setAttribute('content', tema === 'claro' ? '#F4F4FA' : '#07070D'); }
      const boton = document.getElementById('boton-tema');
      if (boton) { boton.setAttribute('aria-label', tema === 'claro' ? textoContenido('cambiar-a-tema-oscuro') : textoContenido('cambiar-a-tema-claro')); }
      if (guardar) {
        try { localStorage.setItem(CLAVE_TEMA, tema); } catch (error) { /* no pasa nada */ }
      }
    }

    // Cambia del tema claro al oscuro (y al revés) y lo guarda.
    function alternarTema() {
      aplicarTema(temaActual() === 'claro' ? 'oscuro' : 'claro', true);
    }

    // ---------- Ruta de etapas ----------

    // Suma las estrellas de todas las misiones de un perfil.
    function totalEstrellasDe(perfil) {
      // Suma de las estrellas de todas las misiones.
      return perfil.estrellasPorMision.reduce(function (suma, valor) { return suma + valor; }, 0);
    }

    // Estrellas totales del perfil activo (0 si todavía no hay ninguno elegido).
    function totalEstrellasGanadas() {
      return estadoJuego ? totalEstrellasDe(estadoJuego) : 0;
    }

    // Número de misiones que ha completado el perfil activo.
    function cantidadMisionesCompletadas() {
      return estadoJuego ? estadoJuego.completadas.filter(Boolean).length : 0;
    }

    // Indica si el perfil activo ha completado todas las misiones de una etapa.
    function etapaCompletada(numeroEtapa) {
      if (!estadoJuego) { return false; }
      return listaEtapas[numeroEtapa - 1].misiones.every(function (numeroMision) {
        return estadoJuego.completadas[numeroMision - 1];
      });
    }

    // Resultado del examen de una etapa en el perfil activo: { aprobado, mejor, intentos, heredado }
    function registroDeExamen(numeroEtapa) {
      const vacio = { aprobado: false, mejor: 0, ultimo: 0, intentos: 0, heredado: false, ultimoDia: '' };
      return (estadoJuego && estadoJuego.examenes && estadoJuego.examenes[numeroEtapa]) || vacio;
    }

    // Indica si el perfil activo ha aprobado el examen de una etapa
    function examenAprobado(numeroEtapa) {
      return registroDeExamen(numeroEtapa).aprobado;
    }

    // Indica si el examen de una etapa ya está hecho por hoy: se empezó hoy o en una fecha POSTERIOR. Solo se puede hacer una vez al día, aunque se salga sin
    // terminarlo o ya esté aprobado. Se compara con «igual o posterior» y no solo con «igual» para que atrasar el reloj del dispositivo no reabra el examen.
    function examenHechoHoy(numeroEtapa) {
      const ultimoDia = registroDeExamen(numeroEtapa).ultimoDia;
      return ultimoDia !== '' && ultimoDia >= fechaLocalIso();
    }

    // Indica si el examen está cerrado porque el reloj del dispositivo va por detrás de la fecha del último examen (es decir, se ha atrasado la fecha)
    function examenCerradoPorReloj(numeroEtapa) {
      return registroDeExamen(numeroEtapa).ultimoDia > fechaLocalIso();
    }

    // Fecha legible (día/mes/año) a partir de una fecha AAAA-MM-DD
    function fechaLegible(fechaIso) {
      return fechaIso.split('-').reverse().join('/');
    }

    // Avance a medias de la actividad de una misión: se guarda en el perfil al pasar de ronda y se borra al terminar la actividad.
    // Si es de un día anterior ya no se retoma (se borra). Solo se guarda un avance a la vez.
    function registrarActividadEnCurso(avance) {
      if (!estadoJuego) { return; }
      estadoJuego.actividadEnCurso = normalizarActividadEnCurso({ mision: avance.mision, indice: avance.indice, aciertos: avance.aciertos,
        semilla: avance.semilla, fallosSeguidos: avance.fallosSeguidos, dia: fechaLocalIso() });
      guardarProgreso();
    }
    // Devuelve el avance guardado si es de hoy y de esa misión; si es de un día anterior lo borra y devuelve null.
    function leerActividadEnCurso(numeroMision) {
      const avance = estadoJuego ? estadoJuego.actividadEnCurso : null;
      if (!avance) { return null; }
      if (avance.dia < fechaLocalIso()) { estadoJuego.actividadEnCurso = null; guardarProgreso(); return null; }
      return avance.mision === numeroMision ? avance : null;
    }
    // Borra el avance de actividad guardado, si lo hay, y guarda el progreso.
    function borrarActividadEnCurso() {
      if (estadoJuego && estadoJuego.actividadEnCurso) { estadoJuego.actividadEnCurso = null; guardarProgreso(); }
    }

    // Examen empezado hoy y todavía sin terminar (null si no hay). Si es de un día anterior ya no se puede retomar: ese intento se dio por usado y se borra.
    // Un examen con fecha posterior a la de hoy (por haber atrasado el reloj) se sigue pudiendo retomar, pero no sirve para empezar otro.
    function examenEnCursoDeHoy() {
      const enCurso = estadoJuego ? estadoJuego.examenEnCurso : null;
      if (!enCurso) { return null; }
      if (enCurso.dia < fechaLocalIso()) {
        estadoJuego.examenEnCurso = null;
        guardarProgreso();
        return null;
      }
      return enCurso;
    }

    // El examen de una etapa se puede hacer cuando se han completado todas sus misiones
    function examenDisponible(numeroEtapa) {
      return etapaCompletada(numeroEtapa) || almacen.ajustes.desbloquearTodo;
    }

    // Una etapa está superada cuando se han completado sus misiones y se ha aprobado su examen. Con el ajuste de desbloquear todo (para docentes), el examen no se exige.
    function bloqueSuperado(numeroEtapa) {
      return etapaCompletada(numeroEtapa) && (almacen.ajustes.desbloquearTodo || examenAprobado(numeroEtapa));
    }

    // La etapa 1 siempre está abierta. Las etapas 2 a 4 se abren una tras otra, al superar la anterior (completar sus misiones y aprobar su examen).
    // De la etapa 5 en adelante (agentes y bloques de academias) cada etapa es independiente: todas se abren al superar la etapa 4, en cualquier orden.
    // Si una etapa ya tiene misiones completadas (por ejemplo, tras migrar datos antiguos), también se considera abierta.
    function etapaDesbloqueada(numeroEtapa) {
      if (!estadoJuego) { return false; }
      if (numeroEtapa === 1 || almacen.ajustes.desbloquearTodo) { return true; }
      const tieneProgreso = listaEtapas[numeroEtapa - 1].misiones.some(function (numeroMision) {
        return estadoJuego.completadas[numeroMision - 1];
      });
      const etapaPrevia = numeroEtapa <= 4 ? numeroEtapa - 1 : 4;
      return tieneProgreso || bloqueSuperado(etapaPrevia);
    }

    // Una misión está desbloqueada cuando lo está su etapa.
    function misionDesbloqueada(numeroMision) {
      return etapaDesbloqueada(listaMisiones[numeroMision - 1].etapa);
    }

    // El diploma se consigue al superar la primera etapa: completar sus misiones y aprobar su examen
    function diplomaDisponible() {
      return bloqueSuperado(1);
    }

    // Nivel del jugador (NPC, Aprendiz, Pro, Crack, Leyenda, Maestro, Sabio o Mito) según sus estrellas
    function nivelDelJugador(estrellas) {
      let indice = 0;
      listaNivelesJugador.forEach(function (nivel, posicion) {
        if (estrellas >= nivel.minimo) { indice = posicion; }
      });
      const actual = listaNivelesJugador[indice];
      const siguiente = listaNivelesJugador[indice + 1] || null;
      const progreso = siguiente ? (estrellas - actual.minimo) / (siguiente.minimo - actual.minimo) : 1;
      return { indice: indice, actual: actual, siguiente: siguiente, progreso: progreso };
    }

    // Ruta recomendada: las etapas 1 a 4 en su orden (con la misión 13
    // antes que la 11); después, cómo escribe un modelo (39), dónde falla (20) y las de seguridad (41 y 42); luego agentes (etapa 5), práctica
    // (etapas 6 a 9), evaluar (13 y 14) y, al final, la ampliación técnica (10 a 12). Lo que no esté en la lista se añade al final.
    function rutaRecomendada() {
      const ruta = [];
      // Añade una misión a la ruta si aún no está y existe.
      function anadir(numero) { if (ruta.indexOf(numero) < 0 && listaMisiones[numero - 1]) { ruta.push(numero); } }
      // Añade a la ruta todas las misiones de una etapa, en su orden.
      function anadirEtapa(numeroEtapa) { listaEtapas[numeroEtapa - 1].misiones.forEach(anadir); }
      [1, 2].forEach(anadirEtapa);
      [10, 12, 11, 13].forEach(anadir);
      anadirEtapa(4);
      [39, 20, 41, 42].forEach(anadir);
      [5, 6, 7, 8, 9, 13, 14, 10, 11, 12, 15].forEach(anadirEtapa);
      listaMisiones.forEach(function (mision) { anadir(mision.numero); });
      return ruta;
    }

    // Primera misión desbloqueada que todavía no se ha completado, siguiendo la ruta recomendada (para el botón «Continuar»)
    function siguienteMisionPendiente() {
      if (!estadoJuego) { return null; }
      const ruta = rutaRecomendada();
      for (let posicion = 0; posicion < ruta.length; posicion++) {
        const mision = listaMisiones[ruta[posicion] - 1];
        if (!estadoJuego.completadas[mision.numero - 1] && misionDesbloqueada(mision.numero)) { return mision; }
      }
      return null;
    }

    // Siguiente cosa que le toca hacer al perfil activo: la primera misión desbloqueada sin completar o, si no hay ninguna, el examen de la primera etapa
    // completada que todavía no ha aprobado. Devuelve { tipo: 'mision', mision }, { tipo: 'examen', etapa }, { tipo: 'espera', etapa } (si el examen ya se ha
    // hecho hoy y hay que esperar a mañana) o null si no queda nada.
    function siguientePasoPendiente() {
      const mision = siguienteMisionPendiente();
      if (mision) { return { tipo: 'mision', mision: mision }; }
      if (!estadoJuego) { return null; }
      for (let posicion = 0; posicion < listaEtapas.length; posicion++) {
        const numeroEtapa = listaEtapas[posicion].numero;
        if (etapaCompletada(numeroEtapa) && !examenAprobado(numeroEtapa)) {
          // Si hoy ya se ha hecho (y no está a medias), no se puede repetir hasta mañana: lo que toca es esperar
          const aMedias = examenEnCursoDeHoy();
          if (examenHechoHoy(numeroEtapa) && !(aMedias && aMedias.etapa === numeroEtapa)) { return { tipo: 'espera', etapa: numeroEtapa }; }
          return { tipo: 'examen', etapa: numeroEtapa };
        }
      }
      return null;
    }

    // Devuelve las estrellas como texto; por ejemplo, «★★☆» para 2 de 3.
    function textoEstrellas(cantidad) {
      return '★'.repeat(cantidad) + '☆'.repeat(ESTRELLAS_POR_MISION - cantidad);
    }

    // Estrellas según los aciertos a la primera: siempre 1 por completar, 2 si hay al menos la mitad, 3 si son todos
    function calcularEstrellas(aciertos, total) {
      if (aciertos === total) { return 3; }
      if (aciertos >= Math.ceil(total / 2)) { return 2; }
      return 1;
    }

    // Estrellas según los intentos necesarios para acertar una pregunta
    function calcularEstrellasPorIntentos(intentos) {
      if (intentos <= 1) { return 3; }
      if (intentos === 2) { return 2; }
      return 1;
    }

    // Actualiza barra de progreso superior y contador de estrellas
    function actualizarMarcadores() {
      const completadas = cantidadMisionesCompletadas();
      const porcentaje = Math.round((completadas / TOTAL_MISIONES) * 100);
      document.getElementById('relleno-progreso').style.width = porcentaje + '%';
      document.getElementById('barra-progreso').setAttribute('aria-valuenow', String(porcentaje));
      document.getElementById('texto-progreso').textContent =
        'Misiones: ' + completadas + ' de ' + TOTAL_MISIONES;
      document.getElementById('contador-estrellas').textContent = totalEstrellasGanadas() + ' / ' + TOTAL_ESTRELLAS;
      document.getElementById('contador-estrellas-texto').textContent = textoContenido('estrellas-ganadas') + ' ' + totalEstrellasGanadas() + ' / ' + TOTAL_ESTRELLAS;
    }

    // Guarda el resultado de una misión (nunca se pierden estrellas al repetir)
    function completarMision(numeroMision, estrellas) {
      if (!estadoJuego) { return; }
      const posicion = numeroMision - 1;
      const etapasAntes = listaEtapas.map(function (etapa) { return etapaCompletada(etapa.numero); });
      const nivelAntes = nivelDelJugador(totalEstrellasGanadas()).indice;

      estadoJuego.completadas[posicion] = true;
      estadoJuego.estrellasPorMision[posicion] = Math.max(estadoJuego.estrellasPorMision[posicion], estrellas);
      guardarProgreso();
      actualizarMarcadores();

      const etapasAhora = listaEtapas.map(function (etapa) { return etapaCompletada(etapa.numero); });
      let claveFrase = 'mision-completada';
      let piezasDeConfeti = 26;
      // Al completar las misiones de una etapa, Byte avisa del examen: completar la etapa no basta para abrir la siguiente
      const etapaTerminada = etapasAhora.findIndex(function (terminada, posicionEtapa) { return terminada && !etapasAntes[posicionEtapa]; });
      if (etapaTerminada >= 0) {
        claveFrase = 'bloque-listo';
        piezasDeConfeti = 60;
      }
      const nivelAhora = nivelDelJugador(totalEstrellasGanadas()).indice;
      let textoGuia = frase(claveFrase, { estrellas: estrellas + (estrellas === 1 ? ' estrella' : ' estrellas'), n: etapaTerminada + 1 });
      if (nivelAhora > nivelAntes) {
        textoGuia += ' ' + frase('subida-de-nivel', { n: nivelAhora + 1, nombre: listaNivelesJugador[nivelAhora].nombre });
        piezasDeConfeti = Math.max(piezasDeConfeti, 70);
      }
      decirGuia(textoGuia, 'celebrando');
      lanzarConfeti(piezasDeConfeti);
      sonar('logro');
      vibrar([40, 30, 40, 30, 120]);
    }

