    /* =====================================================================
       14d. HERRAMIENTAS DE BYTE (pantalla): ventana con seis pestañas
       ===================================================================== */

    const PESTANAS_DE_HERRAMIENTAS = [
      { id: 'datos', nombre: 'Datos personales' },
      { id: 'prompts', nombre: 'Mejorar prompt' },
      { id: 'bulos', nombre: 'Bulos' },
      { id: 'agentes', nombre: 'Agentes' },
      { id: 'duelo', nombre: 'Comparar IA' },
      { id: 'repaso', nombre: 'Repaso' }
    ];
    const PREGUNTAS_POR_RONDA = 5;
    const EJEMPLO_DE_DATOS = 'Hola, me llamo Lucía Pérez y vivo en Calle Mayor 12. Mi móvil es 612 345 678 y mi correo lucia.perez@correo.com. Estudio en el colegio San José y tengo 12 años. Mi DNI es 12345678Z.';
    const EJEMPLO_DE_INSTRUCCION = 'explícame la fotosíntesis';
    const EJEMPLO_DE_BULO = '¡¡URGENTE!! Científicos descubren que el 100% de los móviles causan problemas y no te lo quieren contar. Reenvíalo a todos tus contactos antes de que lo borren!!!';

    let pestanaHerramientas = 'datos';
    let rondaDeRepaso = null;

    // ---------- Piezas pequeñas ----------

    // Crea un elemento HTML con una clase y un texto; el texto se pone con textContent, así que nunca se interpreta como HTML.
    function crearNodo(etiqueta, clase, texto) {
      const nodo = document.createElement(etiqueta);
      if (clase) { nodo.className = clase; }
      if (texto !== undefined && texto !== null) { nodo.textContent = texto; }
      return nodo;
    }

    // Crea un botón con su clase de estilo, su texto y la función que se ejecuta al pulsarlo.
    function crearBoton(texto, clase, alPulsar) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'boton ' + clase;
      boton.textContent = texto;
      boton.addEventListener('click', alPulsar);
      return boton;
    }

    // Crea un área de texto con su etiqueta asociada (límite de 3000 caracteres) y devuelve { caja, area }.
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

    // Crea la zona donde se muestra un resultado: una región con aria-live para que los lectores de pantalla anuncien los cambios.
    function crearZonaDeResultado() {
      const zona = crearNodo('div', 'resultado-herramienta');
      zona.setAttribute('role', 'region');
      zona.setAttribute('aria-label', 'Resultado');
      zona.setAttribute('aria-live', 'polite');
      return zona;
    }

    // Lleva la vista hasta el resultado, para que quien pulsa «Revisar» vea que ha cambiado algo
    function mostrarResultado(zona) {
      window.requestAnimationFrame(function () {
        zona.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth', block: 'start' });
      });
    }

    // Crea un aviso corto de error para una herramienta.
    function crearAvisoDeHerramienta(texto) {
      return crearNodo('p', 'retroalimentacion retroalimentacion-mal', texto);
    }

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
        const marca = crearNodo('mark', 'marca-dato marca-gravedad-' + tipo.gravedad, dato.texto);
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
      if (texto.trim() === '') { zona.appendChild(crearAvisoDeHerramienta('Escribe o pega primero un texto.')); return; }
      const datos = detectarDatosPersonales(texto);
      zona.appendChild(crearNodo('h3', '', datos.length === 0 ? 'No he visto datos personales' : (datos.length === 1 ? 'He encontrado 1 dato personal' : 'He encontrado ' + datos.length + ' datos personales')));
      if (datos.length === 0) {
        zona.appendChild(crearNodo('p', '', 'Pero ojo: esto es una ayuda, no un escudo. No detecto todo (por ejemplo, un apellido suelto o un dato escrito de forma rara). Si dudas, no lo compartas.'));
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
        cabecera.appendChild(crearNodo('span', 'gravedad-dato gravedad-' + datosDelTipo.gravedad, TEXTO_DE_GRAVEDAD[datosDelTipo.gravedad]));
        elemento.appendChild(cabecera);
        elemento.appendChild(crearNodo('p', '', datosDelTipo.consejo));
        lista.appendChild(elemento);
      });
      zona.appendChild(lista);
      zona.appendChild(crearNodo('h4', '', 'Versión más segura'));
      zona.appendChild(crearCajaDeCopia(crearVersionSegura(texto, datos), 'Versión más segura del texto', 'Copiar versión segura'));
      zona.appendChild(crearNodo('p', 'nota-herramienta', 'Esto es una ayuda, no un escudo: no detecta todo. Si dudas, no lo compartas.'));
      mostrarResultado(zona);
    }

    // Lista visible de lo que el detector NO encuentra, para que nadie se fíe de más
    function crearAvisoNoDetecta() {
      const detalles = document.createElement('details');
      detalles.className = 'aviso-no-detecto';
      detalles.open = true;
      detalles.appendChild(crearNodo('summary', '', 'Qué NO detecta esta herramienta'));
      const lista = document.createElement('ul');
      [
        'Un apellido o un nombre suelto, sin «me llamo» delante.',
        'Una dirección escrita en minúsculas o sin número.',
        'Datos escritos con letras o con errores, como «seis uno dos…».',
        'Fotos, capturas de pantalla y documentos.',
        'Cualquier dato que no tenga una forma reconocible.'
      ].forEach(function (texto) { lista.appendChild(crearNodo('li', '', texto)); });
      detalles.appendChild(lista);
      detalles.appendChild(crearNodo('p', 'nota-herramienta', 'Si algo te parece personal, quítalo aunque la herramienta no lo marque.'));
      return detalles;
    }

    // Pinta la pestaña del detector de datos personales: ayuda, lista de lo que no detecta, área de texto y botones.
    function pintarPanelDeDatos(panel) {
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', 'Pega un mensaje o un texto antes de mandárselo a una IA o a alguien. Te marco lo que no deberías compartir. Funciona con reglas fijas, no con una IA, y puede fallar.'));
      panel.appendChild(crearAvisoNoDetecta());
      const campo = crearCampoDeTexto('campo-datos', 'Texto a revisar', 6);
      const zona = crearZonaDeResultado();
      const botones = crearNodo('div', 'fila-botones');
      botones.appendChild(crearBoton('Revisar', 'boton-primario', function () { pintarResultadoDeDatos(zona, campo.area.value); }));
      botones.appendChild(crearBoton('Probar con un ejemplo', 'boton-claro', function () { campo.area.value = EJEMPLO_DE_DATOS; pintarResultadoDeDatos(zona, campo.area.value); }));
      botones.appendChild(crearBoton('Borrar', 'boton-claro', function () { campo.area.value = ''; zona.innerHTML = ''; campo.area.focus(); }));
      panel.appendChild(campo.caja);
      panel.appendChild(botones);
      panel.appendChild(zona);
    }

    // ---------- Pestaña 2: mejorador de prompts ----------

    // Pinta el resultado del mejorador de instrucciones: puntuación de 0 a 5, criterios, avisos y la instrucción mejorada.
    function pintarResultadoDeInstruccion(zona, texto) {
      zona.innerHTML = '';
      if (texto.trim() === '') { zona.appendChild(crearAvisoDeHerramienta('Escribe primero tu prompt.')); return; }
      const analisis = analizarInstruccion(texto);
      zona.appendChild(crearNodo('h3', '', 'Tu prompt: ' + analisis.puntos + ' de 5  ' + '★'.repeat(analisis.puntos) + '☆'.repeat(5 - analisis.puntos)));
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
        aviso.appendChild(crearNodo('h4', '', 'Ojo con esto'));
        const avisos = document.createElement('ul');
        analisis.avisos.forEach(function (texto) { avisos.appendChild(crearNodo('li', '', texto)); });
        aviso.appendChild(avisos);
        zona.appendChild(aviso);
      }
      if (analisis.puntos === 5) {
        zona.appendChild(crearNodo('p', 'retroalimentacion retroalimentacion-bien', '¡Buen prompt! Tiene todo lo importante.'));
      } else {
        zona.appendChild(crearNodo('h4', '', 'Prompt mejorado (cambia lo que va entre corchetes)'));
        zona.appendChild(crearCajaDeCopia(analisis.mejorado, 'Prompt mejorado', 'Copiar prompt'));
      }
      mostrarResultado(zona);
    }

    // Pinta la pestaña del mejorador de instrucciones (prompts).
    function pintarPanelDeInstrucciones(panel) {
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', 'Escribe lo que le pedirías a una IA. Te digo qué le falta para que te conteste mejor. Se basa en reglas fijas, no en una IA.'));
      const campo = crearCampoDeTexto('campo-instruccion', 'Tu prompt', 5);
      const zona = crearZonaDeResultado();
      const botones = crearNodo('div', 'fila-botones');
      botones.appendChild(crearBoton('Analizar mi prompt', 'boton-primario', function () { pintarResultadoDeInstruccion(zona, campo.area.value); }));
      botones.appendChild(crearBoton('Probar con un ejemplo', 'boton-claro', function () { campo.area.value = EJEMPLO_DE_INSTRUCCION; pintarResultadoDeInstruccion(zona, campo.area.value); }));
      botones.appendChild(crearBoton('Borrar', 'boton-claro', function () { campo.area.value = ''; zona.innerHTML = ''; campo.area.focus(); }));
      panel.appendChild(campo.caja);
      panel.appendChild(botones);
      panel.appendChild(zona);
    }

    // ---------- Pestaña 3: comprobador de bulos ----------

    // Pinta las señales de alarma que se detectan en el texto de un posible bulo.
    function pintarSenalesDeBulo(zona, texto) {
      zona.innerHTML = '';
      if (texto.trim() === '') { zona.appendChild(crearNodo('p', 'nota-herramienta', 'No has pegado ningún texto: puedes usar solo las preguntas de abajo.')); return; }
      const senales = buscarSenalesDeBulo(texto);
      zona.appendChild(crearNodo('h3', '', senales.length === 0 ? 'No he visto señales claras en el texto' : (senales.length === 1 ? 'He visto 1 señal de alarma' : 'He visto ' + senales.length + ' señales de alarma')));
      if (senales.length === 0) {
        zona.appendChild(crearNodo('p', 'nota-herramienta', 'Eso no significa que sea verdad: un bulo bien hecho puede parecer normal. Responde a las preguntas de abajo.'));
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
      if (faltan > 0) { zona.appendChild(crearAvisoDeHerramienta('Contesta todas las preguntas para ver el semáforo (te faltan ' + faltan + ').')); return; }
      const senales = campoTexto.value.trim() === '' ? 0 : buscarSenalesDeBulo(campoTexto.value).length;
      const valoracion = valorarBulo(respuestas, senales);
      const iconos = { rojo: '🔴', ambar: '🟠', verde: '🟢' };
      const caja = crearNodo('div', 'semaforo-bulo semaforo-' + valoracion.color);
      caja.appendChild(crearNodo('h3', '', iconos[valoracion.color] + ' ' + valoracion.titulo));
      caja.appendChild(crearNodo('p', '', valoracion.texto));
      caja.appendChild(crearNodo('p', 'nota-herramienta', 'Esta lista no dice si algo es verdad: solo cuánto debes dudar. Para estar seguro, haz una lectura lateral: busca qué dicen otras fuentes fiables.'));
      zona.appendChild(caja);
      mostrarResultado(zona);
    }

    // Pinta la pestaña del comprobador de bulos: texto opcional, señales de alarma, las 6 preguntas y el semáforo.
    function pintarPanelDeBulos(panel) {
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', 'Pega un mensaje o una noticia que te hayan pasado (es opcional) y contesta unas preguntas. Te digo cuánto debes dudar. Usa una lista de señales fijas, no una IA.'));
      const campo = crearCampoDeTexto('campo-bulo', 'Mensaje o noticia (opcional)', 4);
      const zonaSenales = crearZonaDeResultado();
      const botones = crearNodo('div', 'fila-botones');
      botones.appendChild(crearBoton('Buscar señales de alarma', 'boton-primario', function () { pintarSenalesDeBulo(zonaSenales, campo.area.value); }));
      botones.appendChild(crearBoton('Probar con un ejemplo', 'boton-claro', function () { campo.area.value = EJEMPLO_DE_BULO; pintarSenalesDeBulo(zonaSenales, campo.area.value); }));
      botones.appendChild(crearBoton('Borrar', 'boton-claro', function () { campo.area.value = ''; zonaSenales.innerHTML = ''; campo.area.focus(); }));
      panel.appendChild(campo.caja);
      panel.appendChild(botones);
      panel.appendChild(zonaSenales);

      panel.appendChild(crearNodo('h3', 'titulo-preguntas-bulo', 'Ahora, tú decides'));
      PREGUNTAS_DE_BULO.forEach(function (pregunta, posicion) {
        const grupo = crearNodo('fieldset', 'pregunta-bulo');
        grupo.appendChild(crearNodo('legend', '', pregunta.texto));
        const opciones = crearNodo('div', 'opciones-bulo');
        const lista = [['si', 'Sí'], ['no', 'No'], ['no-se', 'No lo sé']];
        if (pregunta.noAplica) { lista.push(['na', 'No lleva']); }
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
      botonSemaforo.appendChild(crearBoton('Ver el semáforo', 'boton-primario', function () { pintarSemaforoDeBulo(zonaSemaforo, campo.area); }));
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
    function pintarResultadoDeAgente(zona, config) {
      const resultado = simularAgente(config);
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
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', 'Diseña tu agente y lánzale una misión simulada: preparar un repaso de los seres vivos. No hay ninguna IA real y no se envía nada. Mira qué cambia según lo que le permitas.'));
      panel.appendChild(crearGrupoDeOpciones('Personalidad', 'agente-personalidad', 'radio', [
        { valor: 'amable', texto: 'Amable y animada', marcada: true }, { valor: 'directa', texto: 'Directa y breve' }, { valor: 'humor', texto: 'Con humor' }
      ]));
      panel.appendChild(crearGrupoDeOpciones('Instrucciones', 'agente-instrucciones', 'radio', [
        { valor: 'preguntas', texto: 'Hazme preguntas antes de dar la respuesta', marcada: true }, { valor: 'pistas', texto: 'Explica con ejemplos y dame pistas' }, { valor: 'solucion', texto: 'Dame la solución directamente' }
      ]));
      panel.appendChild(crearGrupoDeOpciones('Memoria', 'agente-memoria', 'radio', [
        { valor: 'ninguna', texto: 'No recuerda nada', marcada: true }, { valor: 'tarea', texto: 'Recuerda solo esta tarea' }, { valor: 'todo', texto: 'Recuerda todo lo que le cuente' }
      ]));
      panel.appendChild(crearGrupoDeOpciones('Herramientas que puede usar', 'agente-herramientas', 'checkbox', [
        { valor: 'biblioteca', texto: 'Biblioteca de contenidos (simulada)', marcada: true }, { valor: 'calendario', texto: 'Calendario (simulado)' },
        { valor: 'correo', texto: 'Correo (simulado)' }, { valor: 'borrar', texto: 'Borrar archivos (simulado)' }
      ]));
      panel.appendChild(crearGrupoDeOpciones('Límites', 'agente-limites', 'checkbox', [
        { valor: 'permiso', texto: 'Pedir permiso antes de enviar, publicar, comprar o borrar', marcada: true },
        { valor: 'datos', texto: 'No guardar datos personales', marcada: true }, { valor: 'parar', texto: 'Parar tras 6 pasos y preguntar' }
      ]));
      const zona = crearZonaDeResultado();
      const botones = crearNodo('div', 'fila-botones');
      botones.appendChild(crearBoton('Lanzar la misión', 'boton-primario', function () {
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
      zona.appendChild(crearNodo('p', 'nota-herramienta', 'Son respuestas de ejemplo escritas a mano: no son de ninguna IA real ni de ninguna marca.'));
      duelo.respuestas.forEach(function (respuesta) {
        zona.appendChild(crearNodo('p', 'caja-aviso', 'Modelo ' + respuesta.id + ': ' + respuesta.texto));
      });
      zona.appendChild(crearGrupoDeOpciones('¿Qué modelo razona mejor?', 'duelo-mejor', 'radio',
        duelo.respuestas.map(function (respuesta) { return { valor: respuesta.id, texto: 'Modelo ' + respuesta.id }; })));
      zona.appendChild(crearGrupoDeOpciones('Marca lo que NO te creerías sin comprobar', 'duelo-comprobar', 'checkbox',
        duelo.afirmaciones.map(function (afirmacion, posicion) { return { valor: String(posicion), texto: afirmacion.texto }; })));
      const resultado = crearZonaDeResultado();
      const botones = crearNodo('div', 'fila-botones');
      botones.appendChild(crearBoton('Comprobar mi análisis', 'boton-primario', function () {
        const eleccion = valoresMarcados(zona, 'duelo-mejor')[0];
        if (!eleccion) { resultado.innerHTML = ''; resultado.appendChild(crearAvisoDeHerramienta('Elige primero qué modelo razona mejor.')); return; }
        const marcadas = valoresMarcados(zona, 'duelo-comprobar').map(Number);
        const valoracion = valorarDuelo(duelo, eleccion, marcadas);
        resultado.innerHTML = '';
        const mejor = duelo.respuestas.filter(function (respuesta) { return respuesta.mejor; })[0];
        resultado.appendChild(crearNodo('p', 'retroalimentacion ' + (valoracion.elegidaBien ? 'retroalimentacion-bien' : 'retroalimentacion-mal'),
          valoracion.elegidaBien ? 'Bien visto: el Modelo ' + mejor.id + ' razona mejor. ' + mejor.nota : 'Esta vez no. El que mejor razona es el Modelo ' + mejor.id + '. ' + mejor.nota));
        duelo.afirmaciones.forEach(function (afirmacion, posicion) {
          const acierto = valoracion.bien.indexOf(posicion) !== -1 || (!afirmacion.comprobar && valoracion.deMas.indexOf(posicion) === -1);
          resultado.appendChild(crearNodo('p', 'retroalimentacion ' + (acierto ? 'retroalimentacion-bien' : 'retroalimentacion-mal'),
            (afirmacion.comprobar ? 'A comprobar. ' : 'Más fiable. ') + afirmacion.porque));
        });
        resultado.appendChild(crearNodo('p', 'nota-herramienta', 'No se trata de qué IA es la mejor, sino de comprobar si ha hecho bien su trabajo. La que suena más segura no siempre es la que acierta.'));
        mostrarResultado(resultado);
      }));
      zona.appendChild(botones);
      zona.appendChild(resultado);
    }

    // Pinta la pestaña del duelo: botones para elegir el reto y la zona donde se pinta.
    function pintarPanelDeDuelo(panel) {
      panel.appendChild(crearNodo('p', 'ayuda-herramienta', 'El duelo de las inteligencias: misma pregunta, tres respuestas. Elige la mejor razonada, detecta lo dudoso y decide qué comprobarías.'));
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
      barra.setAttribute('aria-label', 'Términos dominados');
      barra.setAttribute('aria-valuemin', '0');
      barra.setAttribute('aria-valuemax', String(total));
      barra.setAttribute('aria-valuenow', String(dominados));
      const relleno = crearNodo('div', 'relleno-xp');
      relleno.style.width = Math.round((dominados / total) * 100) + '%';
      barra.appendChild(relleno);
      caja.appendChild(barra);
      caja.appendChild(crearNodo('p', 'heroe-texto-xp', 'Dominas ' + dominados + ' de ' + total + ' términos. Un término se domina al acertarlo 2 veces seguidas.'));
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
        acierto ? '¡Correcto!' : 'No era esa: la respuesta es «' + nombreCortoDeTermino(pregunta.entrada) + '».'));
      zonaRetroalimentacion.appendChild(crearNodo('p', 'explicacion-repaso', pregunta.entrada.termino + ': ' + pregunta.entrada.definicion + ' Ejemplo: ' + pregunta.entrada.ejemplo));
      const acciones = crearNodo('div', 'fila-botones');
      acciones.appendChild(crearBoton('Practícalo en la misión ' + pregunta.entrada.mision, 'boton-claro', function () {
        cerrarDialogo('ventana-herramientas');
        irAMision(pregunta.entrada.mision);
      }));
      const ultima = rondaDeRepaso.indice === rondaDeRepaso.preguntas.length - 1;
      const siguiente = crearBoton(ultima ? 'Ver el resultado' : 'Siguiente', 'boton-primario', function () {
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
        panel.appendChild(crearNodo('p', 'ayuda-herramienta', 'Elige un perfil para que Byte guarde tu repaso y sepa qué términos se te atragantan.'));
        return;
      }
      if (!rondaDeRepaso) {
        panel.appendChild(crearNodo('p', 'ayuda-herramienta', 'Byte te hace ' + PREGUNTAS_POR_RONDA + ' preguntas sobre los términos del glosario y repite más los que se te atragantan.'));
        panel.appendChild(crearBarraDeDominio());
        const acciones = crearNodo('div', 'fila-botones');
        acciones.appendChild(crearBoton('Empezar una ronda', 'boton-primario', empezarRondaDeRepaso));
        panel.appendChild(acciones);
        return;
      }
      if (rondaDeRepaso.indice >= rondaDeRepaso.preguntas.length) {
        const total = rondaDeRepaso.preguntas.length;
        panel.appendChild(crearNodo('h3', '', 'Has acertado ' + rondaDeRepaso.aciertos + ' de ' + total));
        panel.appendChild(crearNodo('p', '', rondaDeRepaso.aciertos === total ? '¡Ronda perfecta!' : 'Los que has fallado saldrán más veces en las próximas rondas.'));
        panel.appendChild(crearBarraDeDominio());
        const acciones = crearNodo('div', 'fila-botones');
        acciones.appendChild(crearBoton('Otra ronda', 'boton-primario', empezarRondaDeRepaso));
        acciones.appendChild(crearBoton('Cerrar', 'boton-claro', function () { cerrarDialogo('ventana-herramientas'); }));
        panel.appendChild(acciones);
        return;
      }
      const pregunta = rondaDeRepaso.preguntas[rondaDeRepaso.indice];
      panel.appendChild(crearNodo('p', 'progreso-repaso', 'Pregunta ' + (rondaDeRepaso.indice + 1) + ' de ' + rondaDeRepaso.preguntas.length));
      panel.appendChild(crearNodo('h3', '', '¿Qué término es este?'));
      panel.appendChild(crearNodo('p', 'enunciado-repaso', pregunta.enunciado));
      const grupo = crearNodo('div', 'opciones-repaso');
      grupo.setAttribute('role', 'group');
      grupo.setAttribute('aria-label', 'Elige el término');
      const zonaRetroalimentacion = crearZonaDeResultado();
      const botones = [];
      pregunta.opciones.forEach(function (entrada) {
        const boton = crearBoton(nombreCortoDeTermino(entrada), 'boton-claro opcion-repaso', function () { responderRepaso(entrada, botones, zonaRetroalimentacion); });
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
        const boton = crearBoton(pestana.nombre, 'boton-claro pestana-herramienta', function () { pintarHerramienta(pestana.id); });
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
      if (identificador === 'datos') { pintarPanelDeDatos(panel); }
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

