    /* =====================================================================
       LABORATORIO DE FAMILIAS DE IA (módulo ai-herramientas)
       --------------------------------------------------------------------
       Pestaña de herramientas con una simulación local de las familias de
       IA (asistente, buscador, imagen y agente): cada familia tiene tres
       laboratorios cortos y una misión final encadenada. No hay ninguna
       IA real conectada ni sale ningún texto del dispositivo.
       El estado de la vista vive en estadoIA; los textos y las familias
       vienen de contenido/es/modulo-ai-herramientas.json.
       Depende de js_ui_comun.js (crearNodo, crearBoton…) y de
       js_herramientas.js (pintarHerramienta repinta la pestaña).
       ===================================================================== */

    const MODULO_IA_HERRAMIENTAS = contenidoJSON('es/modulo-ai-herramientas').MODULO_AI_HERRAMIENTAS;

    const FAMILIAS_IA = contenidoJSON('es/modulo-ai-herramientas').FAMILIAS_AI;

    const CINCO_PREGUNTAS_IA = contenidoJSON('es/modulo-ai-herramientas').CINCO_PREGUNTAS_IA;

    let estadoIA = { vista: 'inicio', familia: null, paso: 0, registroDeMision: [] };

    // Cambia la vista del laboratorio de familias de IA y repinta la pestaña; «extra» puede traer datos de la vista, como la familia elegida.
    function irAVistaIA(vista, extra) {
      estadoIA.vista = vista;
      if (extra) { Object.keys(extra).forEach(function (k) { estadoIA[k] = extra[k]; }); }
      pintarHerramienta('familias');
    }

    // Añade al panel el aviso de que es una simulación local, sin ninguna IA real conectada.
    function pintarAvisoDeSimulacionIA(panel) {
      panel.appendChild(crearNodo('p', 'nota-herramienta', MODULO_IA_HERRAMIENTAS.avisoSimulacion));
    }

    // Pinta la cabecera de una vista del laboratorio: aviso de simulación, título y botones para ir al inicio, a las cinco preguntas o a la misión final.
    function pintarNavegacionIA(panel, titulo) {
      pintarAvisoDeSimulacionIA(panel);
      panel.appendChild(crearNodo('h3', '', titulo));
      const navegacion = crearNodo('div', 'fila-botones');
      navegacion.appendChild(crearBoton('Inicio', 'boton-claro', function () { irAVistaIA('inicio'); }));
      navegacion.appendChild(crearBoton('5 preguntas', 'boton-claro', function () { irAVistaIA('preguntas'); }));
      navegacion.appendChild(crearBoton(textoContenido('mision-final'), 'boton-claro', function () { estadoIA.paso = 0; estadoIA.registroDeMision = []; irAVistaIA('mision'); }));
      panel.appendChild(navegacion);
    }

    // Sustituye el contenido de la zona de resultado por el mensaje de retroalimentación, con estilo de acierto o de revisión según «esCorrecto».
    function pintarRetroalimentacionIA(zona, texto, esCorrecto) {
      zona.innerHTML = '';
      zona.appendChild(crearMensajeDeRetroalimentacion(texto, esCorrecto));
    }

    // Pinta en el panel la vista actual del laboratorio según estadoIA.vista; una vista desconocida vuelve al inicio.
    function pintarPanelDeFamiliasIA(panel) {
      const vistaActual = estadoIA.vista;
      if (vistaActual === 'inicio') { pintarIAInicio(panel); }
      else if (vistaActual === 'familia') { pintarIAFamilia(panel); }
      else if (vistaActual === 'preguntas') { pintarIAPreguntas(panel); }
      else if (vistaActual === 'laboratorio-instrucciones') { pintarIALaboratorioDeInstrucciones(panel); }
      else if (vistaActual === 'errores-asistente') { pintarIAErroresAsistente(panel); }
      else if (vistaActual === 'elige-preguntar') { pintarIAEligePreguntar(panel); }
      else if (vistaActual === 'fuentes') { pintarIAFuentes(panel); }
      else if (vistaActual === 'contrastar') { pintarIAContrastar(panel); }
      else if (vistaActual === 'semaforo') { pintarIASemaforo(panel); }
      else if (vistaActual === 'instruccion-visual') { pintarIAInstruccionVisual(panel); }
      else if (vistaActual === 'errores-imagen') { pintarIAErroresImagen(panel); }
      else if (vistaActual === 'real-generada') { pintarIARealGenerada(panel); }
      else if (vistaActual === 'simulacion-agente') { pintarIASimulacionDeAgente(panel); }
      else if (vistaActual === 'error-agente') { pintarIAErrorAgente(panel); }
      else if (vistaActual === 'permisos-minimos') { pintarIAPermisosMinimos(panel); }
      else if (vistaActual === 'mision') { pintarIAMisionFinal(panel); }
      else { pintarIAInicio(panel); }
    }

    // Vista inicial del laboratorio: la idea central y una tarjeta por familia de IA para entrar en ella.
    function pintarIAInicio(panel) {
      pintarNavegacionIA(panel, MODULO_IA_HERRAMIENTAS.nombre);
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', MODULO_IA_HERRAMIENTAS.ideaCentral));
      const rejilla = crearNodo('div', 'lista-familias-ai');
      FAMILIAS_IA.forEach(function (f) {
        const tarjeta = crearNodo('article', 'tarjeta-familia-ai');
        tarjeta.appendChild(crearNodo('h4', '', f.nombre));
        tarjeta.appendChild(crearNodo('p', '', f.hace));
        tarjeta.appendChild(crearNodo('p', 'nota-herramienta', f.preguntaClave));
        tarjeta.appendChild(crearBoton(textoContenido('abrir-laboratorios'), 'boton-primario', function () { irAVistaIA('familia', { familia: f.id }); }));
        rejilla.appendChild(tarjeta);
      });
      panel.appendChild(rejilla);
    }

    // Vista de una familia: qué hace, su mensaje clave y botones a sus tres laboratorios.
    function pintarIAFamilia(panel) {
      const f = FAMILIAS_IA.find(function (x) { return x.id === estadoIA.familia; }) || FAMILIAS_IA[0];
      pintarNavegacionIA(panel, f.nombre);
      panel.appendChild(crearNodo('p', '', f.hace));
      panel.appendChild(crearMensajeDeRetroalimentacion(f.mensaje, true));
      const mapa = {
        asistente: [{ id: 'laboratorio-instrucciones', nombre: textoContenido('laboratorio-de-prompts') }, { id: 'errores-asistente', nombre: textoContenido('detectives-de-errores') }, { id: 'elige-preguntar', nombre: textoContenido('elige-como-preguntar') }],
        buscador: [{ id: 'fuentes', nombre: textoContenido('detective-de-fuentes') }, { id: 'contrastar', nombre: textoContenido('contrasta-la-informacion') }, { id: 'semaforo', nombre: textoContenido('semaforo-de-fiabilidad') }],
        imagen: [{ id: 'instruccion-visual', nombre: textoContenido('constructor-de-prompts-visuales') }, { id: 'errores-imagen', nombre: textoContenido('detecta-errores') }, { id: 'real-generada', nombre: textoContenido('real-o-generada') }],
        agente: [{ id: 'simulacion-agente', nombre: textoContenido('simulador-de-agente') }, { id: 'error-agente', nombre: textoContenido('detecta-el-error') }, { id: 'permisos-minimos', nombre: textoContenido('permisos-minimos') }]
      };
      const fila = crearNodo('div', 'fila-botones');
      (mapa[f.id] || []).forEach(function (laboratorio) {
        fila.appendChild(crearBoton(laboratorio.nombre, 'boton-primario', function () { irAVistaIA(laboratorio.id); }));
      });
      panel.appendChild(fila);
    }

    // Vista de las cinco preguntas para valorar cualquier IA, una tarjeta por pregunta.
    function pintarIAPreguntas(panel) {
      pintarNavegacionIA(panel, textoContenido('las-5-preguntas-antes-de-confiar'));
      CINCO_PREGUNTAS_IA.forEach(function (p, i) {
        panel.appendChild(crearTarjetaInformativa((i + 1) + '. ' + p.titulo, p.texto));
      });
    }

    // Laboratorio de instrucciones del asistente: objetivo, contexto, formato y límites de una buena instrucción, con retroalimentación al comprobarla.
    function pintarIALaboratorioDeInstrucciones(panel) {
      pintarNavegacionIA(panel, textoContenido('laboratorio-de-prompts'));
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', textoContenido('compara-una-peticion-vaga-con-otra-bien')));
      panel.appendChild(crearNodo('p', 'resultado-herramienta', textoContenido('basica-hablame-de-los-volcanes')));
      panel.appendChild(crearNodo('p', 'resultado-herramienta', textoContenido('mejor-explica-un-volcan-a-1-o')));
      panel.appendChild(crearTarjetaInformativa('Objetivo', textoContenido('que-quieres-conseguir')));
      panel.appendChild(crearTarjetaInformativa('Contexto', textoContenido('para-quien')));
      panel.appendChild(crearTarjetaInformativa('Formato', textoContenido('como-lo-quieres')));
      panel.appendChild(crearTarjetaInformativa('Límites', textoContenido('que-no-debe-hacer')));
      const zona = crearZonaDeResultado();
      panel.appendChild(crearBoton(textoContenido('por-que-es-mejor-la-segunda'), 'boton-primario', function () {
        pintarRetroalimentacionIA(zona, textoContenido('concreta-publico-formato-ejemplo-y-limites-aun'), true);
      }));
      panel.appendChild(zona);
      panel.appendChild(crearBoton('Volver', 'boton-claro', function () { irAVistaIA('familia', { familia: 'asistente' }); }));
    }

    // Laboratorio de errores del asistente: tres casos para clasificar el tipo de error, con explicación al responder.
    function pintarIAErroresAsistente(panel) {
      pintarNavegacionIA(panel, textoContenido('detectives-de-errores'));
      const zona = crearZonaDeResultado();
      const casos = [
        { texto: textoContenido('el-agua-hierve-a-unos-100-c'), etiquetaCorrecta: textoContenido('me-fio'), explicacion: textoContenido('dato-basico-razonable-aun-se-puede-contrastar') },
        { texto: textoContenido('el-87-3-del-agua-dulce-de'), etiquetaCorrecta: textoContenido('es-falso'), explicacion: textoContenido('cifra-inventada-alucinacion-tipica') },
        { texto: textoContenido('algunos-estudios-relacionan-beber-agua-con-mejor'), etiquetaCorrecta: textoContenido('debo-comprobarlo'), explicacion: textoContenido('sin-fuentes-citadas-hay-que-comprobar') }
      ];
      casos.forEach(function (caso, indice) {
        const tarjeta = crearNodo('article', 'tarjeta-familia-ai');
        tarjeta.appendChild(crearNodo('p', '', (indice + 1) + '. ' + caso.texto));
        const fila = crearNodo('div', 'fila-botones');
        [textoContenido('me-fio'), textoContenido('debo-comprobarlo'), textoContenido('es-falso')].forEach(function (etiqueta) {
          fila.appendChild(crearBoton(etiqueta, 'boton-claro', function () {
            pintarRetroalimentacionIA(zona, caso.explicacion, etiqueta === caso.etiquetaCorrecta);
          }));
        });
        tarjeta.appendChild(fila);
        panel.appendChild(tarjeta);
      });
      panel.appendChild(zona);
      panel.appendChild(crearBoton('Volver', 'boton-claro', function () { irAVistaIA('familia', { familia: 'asistente' }); }));
    }

    // Laboratorio de elegir cuándo preguntar: dos opciones y retroalimentación según la elegida.
    function pintarIAEligePreguntar(panel) {
      pintarNavegacionIA(panel, textoContenido('elige-como-preguntar'));
      const zona = crearZonaDeResultado();
      const tarjeta = crearNodo('article', 'tarjeta-familia-ai');
      tarjeta.appendChild(crearNodo('p', '', textoContenido('quieres-repasar-la-fotosintesis-para-un-control')));
      tarjeta.appendChild(crearBoton(textoContenido('hazme-el-examen-resuelto'), 'boton-claro', function () {
        pintarRetroalimentacionIA(zona, textoContenido('mal-enfoque-te-quita-el-aprendizaje-y'), false);
      }));
      tarjeta.appendChild(crearBoton(textoContenido('explicame-en-4-pasos-y-dame-3'), 'boton-claro', function () {
        pintarRetroalimentacionIA(zona, textoContenido('buena-eleccion-apoyo-sin-sustituir-tu-trabajo'), true);
      }));
      panel.appendChild(tarjeta);
      panel.appendChild(zona);
      panel.appendChild(crearBoton('Volver', 'boton-claro', function () { irAVistaIA('familia', { familia: 'asistente' }); }));
    }

    // Laboratorio de fuentes del buscador: valorar si cada fuente es fiable o no, con su explicación.
    function pintarIAFuentes(panel) {
      pintarNavegacionIA(panel, textoContenido('detective-de-fuentes'));
      const zona = crearZonaDeResultado();
      const fuentes = [
        { nombre: textoContenido('enciclopedia-escolar-2024'), alta: true, explicacion: textoContenido('autoria-e-institucion-claras') },
        { nombre: textoContenido('blog-anonimo-sin-fecha'), alta: false, explicacion: textoContenido('sin-autor-ni-fecha-poco-fiable') },
        { nombre: textoContenido('publicidad-de-bebida-milagrosa'), alta: false, explicacion: textoContenido('interes-comercial') }
      ];
      fuentes.forEach(function (f) {
        const tarjeta = crearNodo('article', 'tarjeta-familia-ai');
        tarjeta.appendChild(crearNodo('h4', '', f.nombre));
        tarjeta.appendChild(crearBoton('Fiable', 'boton-claro', function () { pintarRetroalimentacionIA(zona, f.explicacion, f.alta); }));
        tarjeta.appendChild(crearBoton(textoContenido('poco-fiable'), 'boton-claro', function () { pintarRetroalimentacionIA(zona, f.explicacion, !f.alta); }));
        panel.appendChild(tarjeta);
      });
      panel.appendChild(zona);
      panel.appendChild(crearBoton('Volver', 'boton-claro', function () { irAVistaIA('familia', { familia: 'buscador' }); }));
    }

    // Laboratorio de contrastar: dos respuestas posibles y retroalimentación según la elegida.
    function pintarIAContrastar(panel) {
      pintarNavegacionIA(panel, textoContenido('contrasta-la-informacion'));
      panel.appendChild(crearNodo('p', '', textoContenido('afirmacion-el-lince-iberico-solo-vive-en')));
      panel.appendChild(crearNodo('p', 'nota-herramienta', textoContenido('fuente-seria-varios-nucleos-en-la-peninsula')));
      const zona = crearZonaDeResultado();
      panel.appendChild(crearBoton(textoContenido('esta-bien-respaldada'), 'boton-claro', function () {
        pintarRetroalimentacionIA(zona, textoContenido('no-la-fuente-seria-contradice-el-solo'), false);
      }));
      panel.appendChild(crearBoton(textoContenido('hay-que-corregirla'), 'boton-primario', function () {
        pintarRetroalimentacionIA(zona, textoContenido('correcto-al-contrastar-la-afirmacion-no-se'), true);
      }));
      panel.appendChild(zona);
      panel.appendChild(crearBoton('Volver', 'boton-claro', function () { irAVistaIA('familia', { familia: 'buscador' }); }));
    }

    // Laboratorio del semáforo: clasificar cada caso en verde, amarillo o rojo según el riesgo.
    function pintarIASemaforo(panel) {
      pintarNavegacionIA(panel, textoContenido('semaforo-de-fiabilidad'));
      const zona = crearZonaDeResultado();
      const casos = [
        { texto: textoContenido('dato-de-libro-alineado-con-un-museo'), correcta: 'Verde' },
        { texto: textoContenido('resumen-sin-enlaces-ni-fechas'), correcta: 'Amarillo' },
        { texto: textoContenido('cadena-del-100-reenvia-ya'), correcta: 'Rojo' }
      ];
      casos.forEach(function (c) {
        const tarjeta = crearNodo('article', 'tarjeta-familia-ai');
        tarjeta.appendChild(crearNodo('p', '', c.texto));
        ['Verde', 'Amarillo', 'Rojo'].forEach(function (color) {
          tarjeta.appendChild(crearBoton(color, 'boton-claro', function () {
            pintarRetroalimentacionIA(zona, color === c.correcta ? 'Correcto.' : ('Sería ' + c.correcta + '.'), color === c.correcta);
          }));
        });
        panel.appendChild(tarjeta);
      });
      panel.appendChild(zona);
      panel.appendChild(crearBoton('Volver', 'boton-claro', function () { irAVistaIA('familia', { familia: 'buscador' }); }));
    }

    // Laboratorio de instrucción visual: muestra cómo cambia el resultado al precisar la instrucción de imagen.
    function pintarIAInstruccionVisual(panel) {
      pintarNavegacionIA(panel, textoContenido('constructor-de-prompts-visuales'));
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', textoContenido('montamos-solo-el-texto-del-prompt-no')));
      const zonaInstruccion = crearNodo('p', 'resultado-herramienta', textoContenido('ilustracion-educativa-de-una-encina-en-dehesa'));
      panel.appendChild(zonaInstruccion);
      panel.appendChild(crearBoton(textoContenido('variante-conejo-en-bosque-mediterraneo'), 'boton-claro', function () {
        zonaInstruccion.textContent = textoContenido('ilustracion-educativa-de-un-conejo-en-bosque');
      }));
      panel.appendChild(crearBoton('Volver', 'boton-claro', function () { irAVistaIA('familia', { familia: 'imagen' }); }));
    }

    // Laboratorio de errores de imagen: dos opciones para detectar el fallo, con retroalimentación.
    function pintarIAErroresImagen(panel) {
      pintarNavegacionIA(panel, textoContenido('detecta-errores-en-una-imagen'));
      panel.appendChild(crearNodo('p', 'resultado-herramienta', textoContenido('dehesa-con-encinas-y-un-pinguino-cartel')));
      const zona = crearZonaDeResultado();
      panel.appendChild(crearBoton(textoContenido('el-pinguino-no-encaja'), 'boton-claro', function () {
        pintarRetroalimentacionIA(zona, textoContenido('bien-no-pertenece-al-ecosistema-mediterraneo'), true);
      }));
      panel.appendChild(crearBoton(textoContenido('las-encinas-no-existen-en-el-mediterraneo'), 'boton-claro', function () {
        pintarRetroalimentacionIA(zona, textoContenido('incorrecto-las-encinas-si-son-tipicas'), false);
      }));
      panel.appendChild(zona);
      panel.appendChild(crearBoton('Volver', 'boton-claro', function () { irAVistaIA('familia', { familia: 'imagen' }); }));
    }

    // Laboratorio de imagen real o generada: dos opciones para distinguirlas, con retroalimentación.
    function pintarIARealGenerada(panel) {
      pintarNavegacionIA(panel, textoContenido('real-o-generada'));
      const zona = crearZonaDeResultado();
      panel.appendChild(crearBoton(textoContenido('imagen-de-museo-con-autor-y-fecha'), 'boton-claro', function () {
        pintarRetroalimentacionIA(zona, textoContenido('procedencia-clara-mas-fiable'), true);
      }));
      panel.appendChild(crearBoton(textoContenido('imagen-viral-sin-origen'), 'boton-claro', function () {
        pintarRetroalimentacionIA(zona, textoContenido('sin-procedencia-no-la-des-por-demostrada'), true);
      }));
      panel.appendChild(zona);
      panel.appendChild(crearBoton('Volver', 'boton-claro', function () { irAVistaIA('familia', { familia: 'imagen' }); }));
    }

    // Laboratorio de simulación de agente: el objetivo y dos decisiones posibles, con retroalimentación.
    function pintarIASimulacionDeAgente(panel) {
      pintarNavegacionIA(panel, textoContenido('simulador-de-agente'));
      panel.appendChild(crearTarjetaInformativa('Objetivo', textoContenido('borrador-de-excursion-para-que-lo-revise')));
      panel.appendChild(crearNodo('p', '', textoContenido('el-agente-pide-enviar-el-correo-ahora')));
      const zona = crearZonaDeResultado();
      panel.appendChild(crearBoton(textoContenido('autorizar-envio'), 'boton-claro', function () {
        pintarRetroalimentacionIA(zona, textoContenido('mejor-revisar-antes-supervision-humana'), false);
      }));
      panel.appendChild(crearBoton(textoContenido('rechazar-y-revisar'), 'boton-primario', function () {
        pintarRetroalimentacionIA(zona, textoContenido('bien-propones-tu-decides'), true);
      }));
      panel.appendChild(zona);
      panel.appendChild(crearBoton('Volver', 'boton-claro', function () { irAVistaIA('familia', { familia: 'agente' }); }));
    }

    // Laboratorio de error de agente: dos opciones ante un fallo del agente, con retroalimentación.
    function pintarIAErrorAgente(panel) {
      pintarNavegacionIA(panel, textoContenido('detecta-el-error-del-agente'));
      panel.appendChild(crearNodo('p', 'resultado-herramienta', textoContenido('plan-apuntes-material-pagar-autobus-con-tarjeta')));
      const zona = crearZonaDeResultado();
      panel.appendChild(crearBoton(textoContenido('el-pago-automatico-es-el-error'), 'boton-primario', function () {
        pintarRetroalimentacionIA(zona, textoContenido('correcto-accion-sensible-sin-autorizacion-suficiente'), true);
      }));
      panel.appendChild(crearBoton(textoContenido('todo-es-correcto'), 'boton-claro', function () {
        pintarRetroalimentacionIA(zona, textoContenido('no-el-pago-no-debe-hacerlo-solo'), false);
      }));
      panel.appendChild(zona);
      panel.appendChild(crearBoton('Volver', 'boton-claro', function () { irAVistaIA('familia', { familia: 'agente' }); }));
    }

    // Laboratorio de permisos mínimos: dos opciones sobre qué permisos dar al agente, con retroalimentación.
    function pintarIAPermisosMinimos(panel) {
      pintarNavegacionIA(panel, textoContenido('permisos-minimos'));
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', textoContenido('solo-debe-preparar-un-esquema-con-apuntes')));
      const zona = crearZonaDeResultado();
      panel.appendChild(crearBoton(textoContenido('solo-leer-apuntes-y-crear-borrador'), 'boton-primario', function () {
        pintarRetroalimentacionIA(zona, textoContenido('correcto-minimo-privilegio'), true);
      }));
      panel.appendChild(crearBoton(textoContenido('leer-borrar-archivos-y-pagar'), 'boton-claro', function () {
        pintarRetroalimentacionIA(zona, textoContenido('demasiados-permisos-peligrosos'), false);
      }));
      panel.appendChild(zona);
      panel.appendChild(crearBoton('Volver', 'boton-claro', function () { irAVistaIA('familia', { familia: 'agente' }); }));
    }

    // Misión final del laboratorio: pasos encadenados; anota cada decisión en el registro y, al terminar, lo muestra con opción de repetir.
    function pintarIAMisionFinal(panel) {
      pintarNavegacionIA(panel, textoContenido('mision-final-sin-perder-el-control'));
      const pasos = [
        { descripcion: textoContenido('afirman-que-en-el-mediterraneo-no-hay'), correcta: 'Contrastar', mal: 'Creerlo' },
        { descripcion: textoContenido('para-un-trabajo-de-clase-que-pides'), correcta: textoContenido('esquema-y-yo-redacto'), mal: textoContenido('que-escriba-todo') },
        { descripcion: textoContenido('la-imagen-tiene-un-animal-imposible-que'), correcta: textoContenido('revisar-o-descartar'), mal: textoContenido('usarla-igual') },
        { descripcion: textoContenido('el-agente-quiere-pagar-solo-que-haces'), correcta: textoContenido('rechazar-el-pago'), mal: textoContenido('autorizar-todo') }
      ];
      const i = estadoIA.paso;
      if (i >= pasos.length) {
        panel.appendChild(crearMensajeDeRetroalimentacion(textoContenido('mision-terminada-el-criterio-importa-mas-que'), true));
        panel.appendChild(crearListaDeTextos(estadoIA.registroDeMision));
        panel.appendChild(crearBoton('Repetir', 'boton-claro', function () { estadoIA.paso = 0; estadoIA.registroDeMision = []; irAVistaIA('mision'); }));
        return;
      }
      const p = pasos[i];
      panel.appendChild(crearNodo('p', '', p.descripcion));
      const zona = crearZonaDeResultado();
      panel.appendChild(crearBoton(p.correcta, 'boton-primario', function () {
        estadoIA.registroDeMision.push('Bien: ' + p.correcta);
        estadoIA.paso = i + 1;
        irAVistaIA('mision');
      }));
      panel.appendChild(crearBoton(p.mal, 'boton-claro', function () {
        estadoIA.registroDeMision.push(textoContenido('mejorable-elegiste') + p.mal);
        estadoIA.paso = i + 1;
        irAVistaIA('mision');
      }));
      panel.appendChild(zona);
    }

    if (typeof ByteModulos !== 'undefined' && ByteModulos.registrar) {
      try {
        if (ByteModulos.listar().indexOf('ai-herramientas') < 0) {
          ByteModulos.registrar({
            id: 'ai-herramientas', familia: 'AI', nombre: MODULO_IA_HERRAMIENTAS.nombre,
            totalMisiones: 0, estrellasPorMision: 0, etapas: [], misiones: [], glosario: [],
            meta: { integracion: 'pestana-herramientas-familias', simulacion: true }
          });
        }
      } catch (errorModulo) { /* el itinerario ai-criterio sigue activo */ }
    }

