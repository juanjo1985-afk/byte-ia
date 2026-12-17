    /* =====================================================================
       14d. HERRAMIENTAS DE BYTE (pantalla): pestañas; ayudas de DOM en js_ui_comun.js
       ===================================================================== */

    const PESTANAS_DE_HERRAMIENTAS = contenidoJSON('es/herramientas').PESTANAS_DE_HERRAMIENTAS;
    const PREGUNTAS_POR_RONDA = contenidoJSON('es/herramientas').PREGUNTAS_POR_RONDA;
    const EJEMPLO_DE_DATOS = contenidoJSON('es/herramientas').EJEMPLO_DE_DATOS;
    const EJEMPLO_DE_INSTRUCCION = contenidoJSON('es/herramientas').EJEMPLO_DE_INSTRUCCION;
    const EJEMPLO_DE_BULO = contenidoJSON('es/herramientas').EJEMPLO_DE_BULO;

    let pestanaHerramientas = 'datos';
    let rondaDeRepaso = null;

    // ---------- Piezas pequeñas ----------
    // crearNodo, crearBoton, crearCampoDeTexto, crearZonaDeResultado,
    // crearAvisoDeHerramienta, crearMensajeDeRetroalimentacion, crearTarjetaInformativa
    // y crearListaDeTextos viven en js_ui_comun.js (cargado antes).

    // Crea un área de texto de solo lectura con un botón para copiar su contenido.
    function crearCajaDeCopia(texto, etiqueta, textoBoton) {
      const caja = crearNodo('div', 'caja-copia');
      const area = document.createElement('textarea');
      area.className = 'campo-area';
      area.readOnly = true;
      area.rows = 5;
      area.value = texto;
      area.setAttribute('aria-label', etiqueta);
      caja.appendChild(area);
      caja.appendChild(crearBoton(textoBoton, 'boton-claro', function (evento) { copiarTexto(texto, evento.currentTarget); }));
      return caja;
    }

    // Copia un texto al portapapeles con un área de texto temporal, para cuando falla la API moderna.
    function copiaAlternativa(texto) {
      const auxiliar = document.createElement('textarea');
      auxiliar.value = texto;
      auxiliar.setAttribute('readonly', '');
      auxiliar.style.position = 'fixed';
      auxiliar.style.opacity = '0';
      (document.querySelector('dialog[open]') || document.body).appendChild(auxiliar);
      auxiliar.select();
      // execCommand está obsoleto, pero es el único método que funciona cuando no existe la API moderna del portapapeles.
      try { document.execCommand('copy'); } catch (error) { /* si no se puede, no pasa nada */ }
      auxiliar.parentNode.removeChild(auxiliar);
    }

    // Copia un texto al portapapeles (con la API moderna o, si falla, con la alternativa) y lo confirma en el propio botón con «Copiado».
    function copiarTexto(texto, boton) {
      const original = boton.textContent;
      // Confirma la copia poniendo «Copiado» en el botón durante un segundo y medio y restaurando después su texto.
      const avisar = function () {
        boton.textContent = 'Copiado';
        window.setTimeout(function () { boton.textContent = original; }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texto).then(avisar, function () { copiaAlternativa(texto); avisar(); });
      } else {
        copiaAlternativa(texto);
        avisar();
      }
    }

    // ---------- Pestaña 1: detector de datos personales ----------

    // Reconstruye el texto revisado marcando con <mark> cada dato personal encontrado; todo se inserta como texto, nunca como HTML.
    function pintarTextoMarcado(texto, datos) {
      const parrafo = crearNodo('p', 'texto-revisado');
      let cursor = 0;
      datos.forEach(function (dato) {
        const tipo = TIPOS_DE_DATO[dato.tipo];
        if (dato.inicio > cursor) { parrafo.appendChild(document.createTextNode(texto.slice(cursor, dato.inicio))); }
        const marca = crearNodo('mark', textoContenido('marca-dato-marca-gravedad') + tipo.gravedad, dato.texto);
        marca.setAttribute('data-etiqueta', tipo.nombre.toLowerCase());
        marca.appendChild(crearNodo('span', 'oculto-visualmente', ' (' + tipo.nombre + ')'));
        parrafo.appendChild(marca);
        cursor = dato.fin;
      });
      if (cursor < texto.length) { parrafo.appendChild(document.createTextNode(texto.slice(cursor))); }
      return parrafo;
    }

    // Pinta el resultado del detector de datos personales: recuento, texto marcado, lista de tipos con su gravedad y versión más segura.
    function pintarResultadoDeDatos(zona, texto) {
      zona.innerHTML = '';
      if (texto.trim() === '') { zona.appendChild(crearAvisoDeHerramienta(textoContenido('escribe-o-pega-primero-un-texto'))); return; }
      const datos = detectarDatosPersonales(texto);
      zona.appendChild(crearNodo('h3', '', datos.length === 0 ? textoContenido('no-he-visto-datos-personales') : (datos.length === 1 ? textoContenido('he-encontrado-1-dato-personal') : textoContenido('he-encontrado') + datos.length + textoContenido('trozo-datos-personales'))));
      if (datos.length === 0) {
        zona.appendChild(crearNodo('p', '', textoContenido('pero-ojo-esto-es-una-ayuda-no')));
        mostrarResultado(zona);
        return;
      }
      zona.appendChild(pintarTextoMarcado(texto, datos));
      const cuenta = {};
      // Cuenta cuántos datos hay de cada tipo.
      datos.forEach(function (dato) { cuenta[dato.tipo] = (cuenta[dato.tipo] || 0) + 1; });
      const lista = crearNodo('ul', 'lista-datos');
      // Primero los tipos de dato más graves.
      Object.keys(cuenta).sort(function (a, b) { return TIPOS_DE_DATO[b].gravedad - TIPOS_DE_DATO[a].gravedad; }).forEach(function (tipo) {
        const datosDelTipo = TIPOS_DE_DATO[tipo];
        const elemento = document.createElement('li');
        const cabecera = crearNodo('div', 'cabecera-dato');
        cabecera.appendChild(crearNodo('strong', '', datosDelTipo.nombre + (cuenta[tipo] > 1 ? ' (' + cuenta[tipo] + ')' : '')));
        cabecera.appendChild(crearNodo('span', textoContenido('gravedad-dato-gravedad') + datosDelTipo.gravedad, TEXTO_DE_GRAVEDAD[datosDelTipo.gravedad]));
        elemento.appendChild(cabecera);
        elemento.appendChild(crearNodo('p', '', datosDelTipo.consejo));
        lista.appendChild(elemento);
      });
      zona.appendChild(lista);
      zona.appendChild(crearNodo('h4', '', textoContenido('version-mas-segura')));
      zona.appendChild(crearCajaDeCopia(crearVersionSegura(texto, datos), textoContenido('version-mas-segura-del-texto'), textoContenido('copiar-version-segura')));
      zona.appendChild(crearNodo('p', 'nota-herramienta', textoContenido('esto-es-una-ayuda-no-un-escudo')));
      mostrarResultado(zona);
    }

    // Lista visible de lo que el detector NO encuentra, para que nadie se fíe de más
    function crearAvisoNoDetecta() {
      const detalles = document.createElement('details');
      detalles.className = 'aviso-no-detecto';
      detalles.open = true;
      detalles.appendChild(crearNodo('summary', '', textoContenido('que-no-detecta-esta-herramienta')));
      const lista = document.createElement('ul');
      [
        textoContenido('un-apellido-o-un-nombre-suelto-sin'),
        textoContenido('una-direccion-escrita-en-minusculas-o-sin'),
        textoContenido('datos-escritos-con-letras-o-con-errores'),
        textoContenido('fotos-capturas-de-pantalla-y-documentos'),
        textoContenido('cualquier-dato-que-no-tenga-una-forma')
      ].forEach(function (texto) { lista.appendChild(crearNodo('li', '', texto)); });
      detalles.appendChild(lista);
      detalles.appendChild(crearNodo('p', 'nota-herramienta', textoContenido('si-algo-te-parece-personal-quitalo-aunque')));
      return detalles;
    }

    // Pinta la pestaña del detector de datos personales: ayuda, lista de lo que no detecta, área de texto y botones.
    function pintarPanelDeDatos(panel) {
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', textoContenido('pega-un-mensaje-o-un-texto-antes')));
      panel.appendChild(crearAvisoNoDetecta());
      const campo = crearCampoDeTexto('campo-datos', textoContenido('texto-a-revisar'), 6);
      const zona = crearZonaDeResultado();
      const botones = crearNodo('div', 'fila-botones');
      botones.appendChild(crearBoton('Revisar', 'boton-primario', function () { pintarResultadoDeDatos(zona, campo.area.value); }));
      botones.appendChild(crearBoton(textoContenido('probar-con-un-ejemplo'), 'boton-claro', function () { campo.area.value = EJEMPLO_DE_DATOS; pintarResultadoDeDatos(zona, campo.area.value); }));
      botones.appendChild(crearBoton('Borrar', 'boton-claro', function () { campo.area.value = ''; zona.innerHTML = ''; campo.area.focus(); }));
      panel.appendChild(campo.caja);
      panel.appendChild(botones);
      panel.appendChild(zona);
    }

    // ---------- Pestaña 2: mejorador de instrucciones ----------

    // Pinta el resultado del mejorador de instrucciones: puntuación de 0 a 5, criterios, avisos y la instrucción mejorada.
    function pintarResultadoDeInstruccion(zona, texto) {
      zona.innerHTML = '';
      if (texto.trim() === '') { zona.appendChild(crearAvisoDeHerramienta(textoContenido('escribe-primero-tu-prompt'))); return; }
      const analisis = analizarInstruccion(texto);
      zona.appendChild(crearNodo('h3', '', textoContenido('tu-prompt-2') + analisis.puntos + ' de 5  ' + '★'.repeat(analisis.puntos) + '☆'.repeat(5 - analisis.puntos)));
      const lista = crearNodo('ul', 'lista-criterios');
      analisis.resultados.forEach(function (resultado) {
        const elemento = crearNodo('li', resultado.cumple ? 'criterio-ok' : 'criterio-falta');
        elemento.appendChild(crearNodo('span', 'marca-criterio', resultado.cumple ? '✓' : '✗'));
        const cuerpo = document.createElement('div');
        cuerpo.appendChild(crearNodo('strong', '', (resultado.cumple ? 'Cumple: ' : 'Falta: ') + resultado.criterio.nombre));
        cuerpo.appendChild(crearNodo('p', '', resultado.cumple ? resultado.criterio.ok : resultado.criterio.falta));
        elemento.appendChild(cuerpo);
        lista.appendChild(elemento);
      });
      zona.appendChild(lista);
      if (analisis.avisos.length) {
        const aviso = crearNodo('div', 'aviso-herramienta');
        aviso.appendChild(crearNodo('h4', '', textoContenido('ojo-con-esto')));
        const avisos = document.createElement('ul');
        analisis.avisos.forEach(function (texto) { avisos.appendChild(crearNodo('li', '', texto)); });
        aviso.appendChild(avisos);
        zona.appendChild(aviso);
      }
      if (analisis.puntos === 5) {
        zona.appendChild(crearMensajeDeRetroalimentacion(textoContenido('buen-prompt-tiene-todo-lo-importante'), true));
      } else {
        zona.appendChild(crearNodo('h4', '', textoContenido('prompt-mejorado-cambia-lo-que-va-entre')));
        zona.appendChild(crearCajaDeCopia(analisis.mejorado, textoContenido('prompt-mejorado'), textoContenido('copiar-prompt')));
      }
      mostrarResultado(zona);
    }

    // Pinta la pestaña del mejorador de instrucciones.
    function pintarPanelDeInstrucciones(panel) {
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', textoContenido('escribe-lo-que-le-pedirias-a-una')));
      const campo = crearCampoDeTexto('campo-instruccion', textoContenido('tu-prompt'), 5);
      const zona = crearZonaDeResultado();
      const botones = crearNodo('div', 'fila-botones');
      botones.appendChild(crearBoton(textoContenido('analizar-mi-prompt'), 'boton-primario', function () { pintarResultadoDeInstruccion(zona, campo.area.value); }));
      botones.appendChild(crearBoton(textoContenido('probar-con-un-ejemplo'), 'boton-claro', function () { campo.area.value = EJEMPLO_DE_INSTRUCCION; pintarResultadoDeInstruccion(zona, campo.area.value); }));
      botones.appendChild(crearBoton('Borrar', 'boton-claro', function () { campo.area.value = ''; zona.innerHTML = ''; campo.area.focus(); }));
      panel.appendChild(campo.caja);
      panel.appendChild(botones);
      panel.appendChild(zona);
    }

    // ---------- Pestaña 3: comprobador de bulos ----------

    // Pinta las señales de alarma que se detectan en el texto de un posible bulo.
    function pintarSenalesDeBulo(zona, texto) {
      zona.innerHTML = '';
      if (texto.trim() === '') { zona.appendChild(crearNodo('p', 'nota-herramienta', textoContenido('no-has-pegado-ningun-texto-puedes-usar'))); return; }
      const senales = buscarSenalesDeBulo(texto);
      zona.appendChild(crearNodo('h3', '', senales.length === 0 ? textoContenido('no-he-visto-senales-claras-en-el') : (senales.length === 1 ? textoContenido('he-visto-1-senal-de-alarma') : textoContenido('he-visto') + senales.length + textoContenido('trozo-senales-de-alarma'))));
      if (senales.length === 0) {
        zona.appendChild(crearNodo('p', 'nota-herramienta', textoContenido('eso-no-significa-que-sea-verdad-un')));
        return;
      }
      const lista = crearNodo('ul', 'lista-criterios');
      senales.forEach(function (senal) {
        const elemento = crearNodo('li', 'criterio-falta');
        elemento.appendChild(crearNodo('span', 'marca-criterio', '!'));
        const cuerpo = document.createElement('div');
        cuerpo.appendChild(crearNodo('strong', '', senal.nombre));
        cuerpo.appendChild(crearNodo('p', '', senal.explicacion));
        elemento.appendChild(cuerpo);
        lista.appendChild(elemento);
      });
      zona.appendChild(lista);
      mostrarResultado(zona);
    }

    // Lee las respuestas a las 6 preguntas, valora el posible bulo y pinta el semáforo con su explicación.
    function pintarSemaforoDeBulo(zona, campoTexto) {
      zona.innerHTML = '';
      const respuestas = [];
      let faltan = 0;
      PREGUNTAS_DE_BULO.forEach(function (pregunta, posicion) {
        const marcada = document.querySelector('input[name="bulo-' + posicion + '"]:checked');
        respuestas.push(marcada ? marcada.value : null);
        if (!marcada) { faltan++; }
      });
      if (faltan > 0) { zona.appendChild(crearAvisoDeHerramienta(textoContenido('contesta-todas-las-preguntas-para-ver-el') + faltan + ').')); return; }
      const senales = campoTexto.value.trim() === '' ? 0 : buscarSenalesDeBulo(campoTexto.value).length;
      const valoracion = valorarBulo(respuestas, senales);
      const iconos = { rojo: '🔴', ambar: '🟠', verde: '🟢' };
      const caja = crearNodo('div', textoContenido('semaforo-bulo-semaforo') + valoracion.color);
      caja.appendChild(crearNodo('h3', '', iconos[valoracion.color] + ' ' + valoracion.titulo));
      caja.appendChild(crearNodo('p', '', valoracion.texto));
      caja.appendChild(crearNodo('p', 'nota-herramienta', textoContenido('esta-lista-no-dice-si-algo-es')));
      zona.appendChild(caja);
      mostrarResultado(zona);
    }

    // Pinta la pestaña del comprobador de bulos: texto opcional, señales de alarma, las 6 preguntas y el semáforo.
    function pintarPanelDeBulos(panel) {
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', textoContenido('pega-un-mensaje-o-una-noticia-que')));
      const campo = crearCampoDeTexto('campo-bulo', textoContenido('mensaje-o-noticia-opcional'), 4);
      const zonaSenales = crearZonaDeResultado();
      const botones = crearNodo('div', 'fila-botones');
      botones.appendChild(crearBoton(textoContenido('buscar-senales-de-alarma'), 'boton-primario', function () { pintarSenalesDeBulo(zonaSenales, campo.area.value); }));
      botones.appendChild(crearBoton(textoContenido('probar-con-un-ejemplo'), 'boton-claro', function () { campo.area.value = EJEMPLO_DE_BULO; pintarSenalesDeBulo(zonaSenales, campo.area.value); }));
      botones.appendChild(crearBoton('Borrar', 'boton-claro', function () { campo.area.value = ''; zonaSenales.innerHTML = ''; campo.area.focus(); }));
      panel.appendChild(campo.caja);
      panel.appendChild(botones);
      panel.appendChild(zonaSenales);

      panel.appendChild(crearNodo('h3', 'titulo-preguntas-bulo', textoContenido('ahora-tu-decides')));
      PREGUNTAS_DE_BULO.forEach(function (pregunta, posicion) {
        const grupo = crearNodo('fieldset', 'pregunta-bulo');
        grupo.appendChild(crearNodo('legend', '', pregunta.texto));
        const opciones = crearNodo('div', 'opciones-bulo');
        const lista = [['si', 'Sí'], ['no', 'No'], ['no-se', textoContenido('no-lo-se')]];
        if (pregunta.noAplica) { lista.push(['na', textoContenido('no-lleva')]); }
        lista.forEach(function (par) {
          const etiqueta = crearNodo('label', 'opcion-bulo');
          const radio = document.createElement('input');
          radio.type = 'radio';
          radio.name = 'bulo-' + posicion;
          radio.value = par[0];
          etiqueta.appendChild(radio);
          etiqueta.appendChild(crearNodo('span', '', par[1]));
          opciones.appendChild(etiqueta);
        });
        grupo.appendChild(opciones);
        panel.appendChild(grupo);
      });
      const zonaSemaforo = crearZonaDeResultado();
      const botonSemaforo = crearNodo('div', 'fila-botones');
      botonSemaforo.appendChild(crearBoton(textoContenido('ver-el-semaforo'), 'boton-primario', function () { pintarSemaforoDeBulo(zonaSemaforo, campo.area); }));
      panel.appendChild(botonSemaforo);
      panel.appendChild(zonaSemaforo);
    }

    // ---------- Pestaña: constructor de agentes ----------

    // Crea una pregunta con opciones dentro de un grupo (de una sola respuesta con «radio» o de varias con «checkbox»), con el mismo aspecto que las del comprobador de bulos.
    function crearGrupoDeOpciones(titulo, nombre, tipo, opciones) {
      const grupo = crearNodo('fieldset', 'pregunta-bulo');
      grupo.appendChild(crearNodo('legend', '', titulo));
      const caja = crearNodo('div', 'opciones-bulo');
      opciones.forEach(function (opcion) {
        const etiqueta = crearNodo('label', 'opcion-bulo');
        const campo = document.createElement('input');
        campo.type = tipo;
        campo.name = nombre;
        campo.value = opcion.valor;
        if (opcion.marcada) { campo.checked = true; }
        etiqueta.appendChild(campo);
        etiqueta.appendChild(crearNodo('span', '', opcion.texto));
        caja.appendChild(etiqueta);
      });
      grupo.appendChild(caja);
      return grupo;
    }

    // Devuelve los valores marcados de un grupo de opciones del panel.
    function valoresMarcados(panel, nombre) {
      return Array.prototype.map.call(panel.querySelectorAll('input[name="' + nombre + '"]:checked'), function (campo) { return campo.value; });
    }

    // Pinta el registro de la misión simulada: cada paso en verde, o en rojo si hay algo que vigilar.
    function pintarResultadoDeAgente(zona, configuracion) {
      const resultado = simularAgente(configuracion);
      zona.innerHTML = '';
      const caja = crearNodo('div', '');
      resultado.pasos.forEach(function (paso) {
        caja.appendChild(crearNodo('p', 'retroalimentacion ' + (paso.riesgo ? 'retroalimentacion-mal' : 'retroalimentacion-bien'), (paso.riesgo ? 'Atención: ' : '') + paso.texto));
      });
      caja.appendChild(crearNodo('p', 'nota-herramienta', resultado.cierre));
      zona.appendChild(caja);
      mostrarResultado(zona);
    }

    // Pinta la pestaña del constructor: eliges cómo es tu agente, lanzas una misión simulada y ves qué cambia según lo que permites.
    function pintarPanelDeAgentes(panel) {
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', textoContenido('disena-tu-agente-y-lanzale-una-mision')));
      panel.appendChild(crearGrupoDeOpciones('Personalidad', 'agente-personalidad', 'radio', [
        { valor: 'amable', texto: textoContenido('amable-y-animada'), marcada: true }, { valor: 'directa', texto: textoContenido('directa-y-breve') }, { valor: 'humor', texto: textoContenido('con-humor') }
      ]));
      panel.appendChild(crearGrupoDeOpciones('Instrucciones', 'agente-instrucciones', 'radio', [
        { valor: 'preguntas', texto: textoContenido('hazme-preguntas-antes-de-dar-la-respuesta'), marcada: true }, { valor: 'pistas', texto: textoContenido('explica-con-ejemplos-y-dame-pistas') }, { valor: 'solucion', texto: textoContenido('dame-la-solucion-directamente') }
      ]));
      panel.appendChild(crearGrupoDeOpciones('Memoria', 'agente-memoria', 'radio', [
        { valor: 'ninguna', texto: textoContenido('no-recuerda-nada'), marcada: true }, { valor: 'tarea', texto: textoContenido('recuerda-solo-esta-tarea') }, { valor: 'todo', texto: textoContenido('recuerda-todo-lo-que-le-cuente') }
      ]));
      panel.appendChild(crearGrupoDeOpciones(textoContenido('herramientas-que-puede-usar'), 'agente-herramientas', 'checkbox', [
        { valor: 'biblioteca', texto: textoContenido('biblioteca-de-contenidos-simulada'), marcada: true }, { valor: 'calendario', texto: textoContenido('calendario-simulado') },
        { valor: 'correo', texto: textoContenido('correo-simulado') }, { valor: 'borrar', texto: textoContenido('borrar-archivos-simulado') }
      ]));
      panel.appendChild(crearGrupoDeOpciones('Límites', 'agente-limites', 'checkbox', [
        { valor: 'permiso', texto: textoContenido('pedir-permiso-antes-de-enviar-publicar-comprar'), marcada: true },
        { valor: 'datos', texto: textoContenido('no-guardar-datos-personales'), marcada: true }, { valor: 'parar', texto: textoContenido('parar-tras-6-pasos-y-preguntar') }
      ]));
      const zona = crearZonaDeResultado();
      const botones = crearNodo('div', 'fila-botones');
      botones.appendChild(crearBoton(textoContenido('lanzar-la-mision'), 'boton-primario', function () {
        pintarResultadoDeAgente(zona, {
          personalidad: valoresMarcados(panel, 'agente-personalidad')[0],
          instrucciones: valoresMarcados(panel, 'agente-instrucciones')[0],
          memoria: valoresMarcados(panel, 'agente-memoria')[0],
          herramientas: valoresMarcados(panel, 'agente-herramientas'),
          limites: valoresMarcados(panel, 'agente-limites')
        });
      }));
      panel.appendChild(botones);
      panel.appendChild(zona);
    }

    // ---------- Pestaña: el duelo de las inteligencias ----------

    // Pinta un reto: la pregunta, las tres respuestas de ejemplo, qué respuesta razona mejor y qué afirmaciones no se creerían sin comprobar.
    function pintarDuelo(zona, indice) {
      zona.innerHTML = '';
      const duelo = DUELOS_DE_IA[indice];
      zona.appendChild(crearNodo('h3', '', duelo.titulo));
      zona.appendChild(crearNodo('p', 'ayuda-herramienta', 'Pregunta: «' + duelo.pregunta + '»'));
      zona.appendChild(crearNodo('p', 'nota-herramienta', textoContenido('son-respuestas-de-ejemplo-escritas-a-mano')));
      duelo.respuestas.forEach(function (respuesta) {
        zona.appendChild(crearNodo('p', 'caja-aviso', 'Modelo ' + respuesta.id + ': ' + respuesta.texto));
      });
      zona.appendChild(crearGrupoDeOpciones(textoContenido('que-modelo-razona-mejor'), 'duelo-mejor', 'radio',
        duelo.respuestas.map(function (respuesta) { return { valor: respuesta.id, texto: 'Modelo ' + respuesta.id }; })));
      zona.appendChild(crearGrupoDeOpciones(textoContenido('marca-lo-que-no-te-creerias-sin'), 'duelo-comprobar', 'checkbox',
        duelo.afirmaciones.map(function (afirmacion, posicion) { return { valor: String(posicion), texto: afirmacion.texto }; })));
      const resultado = crearZonaDeResultado();
      const botones = crearNodo('div', 'fila-botones');
      botones.appendChild(crearBoton(textoContenido('comprobar-mi-analisis'), 'boton-primario', function () {
        const eleccion = valoresMarcados(zona, 'duelo-mejor')[0];
        if (!eleccion) { resultado.innerHTML = ''; resultado.appendChild(crearAvisoDeHerramienta(textoContenido('elige-primero-que-modelo-razona-mejor'))); return; }
        const marcadas = valoresMarcados(zona, 'duelo-comprobar').map(Number);
        const valoracion = valorarDuelo(duelo, eleccion, marcadas);
        resultado.innerHTML = '';
        const mejor = duelo.respuestas.filter(function (respuesta) { return respuesta.mejor; })[0];
        resultado.appendChild(crearNodo('p', 'retroalimentacion ' + (valoracion.elegidaBien ? 'retroalimentacion-bien' : 'retroalimentacion-mal'),
          valoracion.elegidaBien ? textoContenido('bien-visto-el-modelo') + mejor.id + textoContenido('trozo-razona-mejor') + mejor.nota : textoContenido('esta-vez-no-el-que-mejor-razona') + mejor.id + '. ' + mejor.nota));
        duelo.afirmaciones.forEach(function (afirmacion, posicion) {
          const acierto = valoracion.bien.indexOf(posicion) !== -1 || (!afirmacion.comprobar && valoracion.deMas.indexOf(posicion) === -1);
          resultado.appendChild(crearNodo('p', 'retroalimentacion ' + (acierto ? 'retroalimentacion-bien' : 'retroalimentacion-mal'),
            (afirmacion.comprobar ? 'A comprobar. ' : textoContenido('mas-fiable')) + afirmacion.porque));
        });
        resultado.appendChild(crearNodo('p', 'nota-herramienta', textoContenido('no-se-trata-de-que-ia-es')));
        mostrarResultado(resultado);
      }));
      zona.appendChild(botones);
      zona.appendChild(resultado);
    }

    // Pinta la pestaña del duelo: botones para elegir el reto y la zona donde se pinta.
    function pintarPanelDeDuelo(panel) {
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', textoContenido('el-duelo-de-las-inteligencias-misma-pregunta')));
      const zona = crearNodo('div', '');
      const fila = crearNodo('div', 'fila-botones');
      DUELOS_DE_IA.forEach(function (duelo, indice) {
        const boton = crearBoton('Reto ' + (indice + 1) + ': ' + duelo.titulo, 'boton-claro', function () {
          fila.querySelectorAll('button').forEach(function (otro) { otro.setAttribute('aria-pressed', otro === boton ? 'true' : 'false'); });
          pintarDuelo(zona, indice);
        });
        boton.setAttribute('aria-pressed', indice === 0 ? 'true' : 'false');
        fila.appendChild(boton);
      });
      panel.appendChild(fila);
      panel.appendChild(zona);
      pintarDuelo(zona, 0);
    }

    // ---------- Pestaña 4: repaso ----------

    // Crea la barra que muestra cuántos términos del glosario se dominan (2 aciertos seguidos).
    function crearBarraDeDominio() {
      const total = listaGlosario.length;
      const dominados = cantidadDeTerminosDominados();
      const caja = crearNodo('div', 'dominio-repaso');
      const barra = crearNodo('div', 'barra-xp');
      barra.setAttribute('role', 'progressbar');
      barra.setAttribute('aria-label', textoContenido('terminos-dominados'));
      barra.setAttribute('aria-valuemin', '0');
      barra.setAttribute('aria-valuemax', String(total));
      barra.setAttribute('aria-valuenow', String(dominados));
      const relleno = crearNodo('div', 'relleno-xp');
      relleno.style.width = Math.round((dominados / total) * 100) + '%';
      barra.appendChild(relleno);
      caja.appendChild(barra);
      caja.appendChild(crearNodo('p', 'heroe-texto-xp', 'Dominas ' + dominados + ' de ' + total + textoContenido('trozo-terminos-un-termino-se-domina-al-acertarlo-2-vec')));
      return caja;
    }

    // Empieza una ronda de repaso con las preguntas elegidas, que dan más peso a los términos que más se fallan.
    function empezarRondaDeRepaso() {
      rondaDeRepaso = {
        preguntas: elegirTerminosDeRepaso(PREGUNTAS_POR_RONDA).map(crearPreguntaDeRepaso),
        indice: 0,
        aciertos: 0,
        respondida: false
      };
      pintarHerramienta('repaso');
    }

    // Registra la respuesta a una pregunta del repaso, marca la opción correcta y la incorrecta, explica el término y ofrece seguir.
    function responderRepaso(opcion, botones, zonaRetroalimentacion) {
      if (rondaDeRepaso.respondida) { return; }
      rondaDeRepaso.respondida = true;
      const pregunta = rondaDeRepaso.preguntas[rondaDeRepaso.indice];
      const acierto = opcion === pregunta.entrada;
      if (acierto) { rondaDeRepaso.aciertos++; }
      registrarRepaso(pregunta.entrada, acierto);
      botones.forEach(function (par) {
        par.boton.setAttribute('aria-disabled', 'true');
        if (par.entrada === pregunta.entrada) { par.boton.classList.add('opcion-correcta'); par.boton.textContent = '✓ ' + nombreCortoDeTermino(par.entrada); }
        else if (par.entrada === opcion) { par.boton.classList.add('opcion-incorrecta'); par.boton.textContent = '✗ ' + nombreCortoDeTermino(par.entrada); }
      });
      zonaRetroalimentacion.innerHTML = '';
      zonaRetroalimentacion.appendChild(crearNodo('p', 'retroalimentacion ' + (acierto ? 'retroalimentacion-bien' : 'retroalimentacion-mal'),
        acierto ? textoContenido('correcto') : textoContenido('no-era-esa-la-respuesta-es') + nombreCortoDeTermino(pregunta.entrada) + '».'));
      zonaRetroalimentacion.appendChild(crearNodo('p', 'explicacion-repaso', pregunta.entrada.termino + ': ' + pregunta.entrada.definicion + ' Ejemplo: ' + pregunta.entrada.ejemplo));
      const acciones = crearNodo('div', 'fila-botones');
      acciones.appendChild(crearBoton(textoContenido('practicalo-en-la-mision') + pregunta.entrada.mision, 'boton-claro', function () {
        cerrarDialogo('ventana-herramientas');
        irAMision(pregunta.entrada.mision);
      }));
      const ultima = rondaDeRepaso.indice === rondaDeRepaso.preguntas.length - 1;
      const siguiente = crearBoton(ultima ? textoContenido('ver-el-resultado') : 'Siguiente', 'boton-primario', function () {
        rondaDeRepaso.indice++;
        rondaDeRepaso.respondida = false;
        pintarHerramienta('repaso');
      });
      acciones.appendChild(siguiente);
      zonaRetroalimentacion.appendChild(acciones);
      siguiente.focus();
    }

    // Pinta la pestaña del repaso según su estado: sin perfil, inicio, pregunta en curso o resultado final.
    function pintarPanelDeRepaso(panel) {
      if (!estadoJuego) {
        panel.appendChild(crearNodo('p', 'ayuda-herramienta', textoContenido('elige-un-perfil-para-que-byte-guarde')));
        return;
      }
      if (!rondaDeRepaso) {
        panel.appendChild(crearNodo('p', 'ayuda-herramienta', textoContenido('byte-te-hace') + PREGUNTAS_POR_RONDA + textoContenido('trozo-preguntas-sobre-los-terminos-del-glosario-y-repi')));
        panel.appendChild(crearBarraDeDominio());
        const acciones = crearNodo('div', 'fila-botones');
        acciones.appendChild(crearBoton(textoContenido('empezar-una-ronda'), 'boton-primario', empezarRondaDeRepaso));
        panel.appendChild(acciones);
        return;
      }
      if (rondaDeRepaso.indice >= rondaDeRepaso.preguntas.length) {
        const total = rondaDeRepaso.preguntas.length;
        panel.appendChild(crearNodo('h3', '', textoContenido('has-acertado-2') + rondaDeRepaso.aciertos + ' de ' + total));
        panel.appendChild(crearNodo('p', '', rondaDeRepaso.aciertos === total ? textoContenido('ronda-perfecta') : textoContenido('los-que-has-fallado-saldran-mas-veces')));
        panel.appendChild(crearBarraDeDominio());
        const acciones = crearNodo('div', 'fila-botones');
        acciones.appendChild(crearBoton(textoContenido('otra-ronda'), 'boton-primario', empezarRondaDeRepaso));
        acciones.appendChild(crearBoton('Cerrar', 'boton-claro', function () { cerrarDialogo('ventana-herramientas'); }));
        panel.appendChild(acciones);
        return;
      }
      const pregunta = rondaDeRepaso.preguntas[rondaDeRepaso.indice];
      panel.appendChild(crearNodo('p', 'progreso-repaso', 'Pregunta ' + (rondaDeRepaso.indice + 1) + ' de ' + rondaDeRepaso.preguntas.length));
      panel.appendChild(crearNodo('h3', '', textoContenido('que-termino-es-este')));
      panel.appendChild(crearNodo('p', 'enunciado-repaso', pregunta.enunciado));
      const grupo = crearNodo('div', 'opciones-repaso');
      grupo.setAttribute('role', 'group');
      grupo.setAttribute('aria-label', textoContenido('elige-el-termino'));
      const zonaRetroalimentacion = crearZonaDeResultado();
      const botones = [];
      pregunta.opciones.forEach(function (entrada) {
        const boton = crearBoton(nombreCortoDeTermino(entrada), textoContenido('boton-claro-opcion-repaso'), function () { responderRepaso(entrada, botones, zonaRetroalimentacion); });
        botones.push({ boton: boton, entrada: entrada });
        grupo.appendChild(boton);
      });
      panel.appendChild(grupo);
      panel.appendChild(zonaRetroalimentacion);
    }

    // ---------- La ventana ----------

    // Pinta los botones de las pestañas de las herramientas y marca la que está activa.
    function pintarPestanas() {
      const zona = document.getElementById('pestanas-herramientas');
      zona.innerHTML = '';
      PESTANAS_DE_HERRAMIENTAS.forEach(function (pestana) {
        const boton = crearBoton(pestana.nombre, textoContenido('boton-claro-pestana-herramienta'), function () { pintarHerramienta(pestana.id); });
        boton.setAttribute('aria-pressed', pestana.id === pestanaHerramientas ? 'true' : 'false');
        zona.appendChild(boton);
      });
    }

    // Cambia a una pestaña de las herramientas y pinta su contenido.
    function pintarHerramienta(identificador) {
      pestanaHerramientas = identificador;
      pintarPestanas();
      const panel = document.getElementById('panel-herramienta');
      panel.innerHTML = '';
      if (identificador === 'familias') { pintarPanelDeFamiliasIA(panel); }
      else if (identificador === 'datos') { pintarPanelDeDatos(panel); }
      else if (identificador === 'prompts') { pintarPanelDeInstrucciones(panel); }
      else if (identificador === 'bulos') { pintarPanelDeBulos(panel); }
      else if (identificador === 'agentes') { pintarPanelDeAgentes(panel); }
      else if (identificador === 'duelo') { pintarPanelDeDuelo(panel); }
      else { pintarPanelDeRepaso(panel); }
    }

    // Abre la ventana de las herramientas de Byte en la pestaña indicada (si no es válida, en la última usada).
    function abrirHerramientas(pestana) {
      const valida = PESTANAS_DE_HERRAMIENTAS.some(function (opcion) { return opcion.id === pestana; });
      rondaDeRepaso = null;
      pintarHerramienta(valida ? pestana : pestanaHerramientas);
      abrirDialogo('ventana-herramientas');
    }

