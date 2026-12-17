/* =====================================================================
   EXAMEN (alumnado): hacer el examen, guardarlo en el navegador y descargar el archivo de entrega
   ===================================================================== */

// Claves de localStorage: el examen empezado (borrador) y el examen ya entregado
const CLAVE_BORRADOR = 'byte-ia-examen-borrador';
const CLAVE_ENTREGA = 'byte-ia-examen-entrega';

// Segundos que quedan cuando se avisa de que el tiempo se acaba
const SEGUNDOS_DE_AVISO = 300;

// Borrador y entrega caducan a los 30 días en este dispositivo (PRIV-02)
const MILISEGUNDOS_CADUCIDAD = 30 * 24 * 60 * 60 * 1000;

// Estado del examen. «respuestas» guarda, por número de pregunta, la letra (test), V o F (verdadero/falso) o un objeto con los textos (escritas).
const estado = { nombre: '', curso: '', inicio: 0, cronometro: true, respuestas: {}, temporizador: null, guardado: null, avisado5: false, avisado0: false, entrega: null };

// Muestra una de las tres pantallas (inicio, examen o final) y oculta las demás; lleva el foco al título de la que se muestra
function mostrarPantalla(identificador) {
  ['pantalla-inicio', 'pantalla-examen', 'pantalla-final'].forEach(function (pantalla) { porId(pantalla).hidden = (pantalla !== identificador); });
  const titulo = porId(identificador === 'pantalla-examen' ? 'titulo-examen' : (identificador === 'pantalla-final' ? 'titulo-final' : 'titulo-inicio'));
  titulo.setAttribute('tabindex', '-1');
  titulo.focus();
  window.scrollTo(0, 0);
}

// Respuesta en blanco de una pregunta: una cadena vacía en el test y el verdadero/falso, y un objeto con una cadena vacía por campo en las escritas
function respuestaVacia(pregunta) {
  if (pregunta.tipo !== 'escrita') { return ''; }
  const campos = {};
  pregunta.campos.forEach(function (campo) { campos[campo.id] = ''; });
  return campos;
}

// Rellena con respuestas en blanco las preguntas que no tengan respuesta (por ejemplo, al empezar)
function prepararRespuestas() {
  PREGUNTAS_DEL_EXAMEN.forEach(function (pregunta) {
    if (estado.respuestas[pregunta.numero] === undefined) { estado.respuestas[pregunta.numero] = respuestaVacia(pregunta); }
  });
}

// ¿Está contestada la pregunta? En las escritas basta con que un campo tenga texto
function estaContestada(pregunta) {
  const respuesta = estado.respuestas[pregunta.numero];
  if (typeof respuesta === 'string') { return respuesta !== ''; }
  return Object.keys(respuesta).some(function (campo) { return respuesta[campo].trim() !== ''; });
}

// Lista de números de las preguntas que todavía no tienen respuesta
function preguntasSinContestar() {
  return PREGUNTAS_DEL_EXAMEN.filter(function (pregunta) { return !estaContestada(pregunta); }).map(function (pregunta) { return pregunta.numero; });
}

// Actualiza el texto «Contestadas: X de 22» de la barra
function actualizarProgreso() {
  const total = PREGUNTAS_DEL_EXAMEN.length;
  porId('progreso').textContent = 'Contestadas: ' + (total - preguntasSinContestar().length) + ' de ' + total;
}

// Guarda en este navegador el examen empezado, para poder continuar si se cierra la página
function guardarBorrador() {
  const guardado = guardarAlmacenado(CLAVE_BORRADOR, { nombre: estado.nombre, curso: estado.curso, inicio: estado.inicio, guardadoEn: Date.now(), cronometro: estado.cronometro, respuestas: estado.respuestas });
  if (!guardado) { porId('aviso-tiempo').textContent = textoContenido('aviso-sin-guardar-examen'); porId('aviso-tiempo').hidden = false; }
}

// Guarda el borrador medio segundo después de la última respuesta, para no guardar con cada letra que se escribe
function programarGuardado() {
  window.clearTimeout(estado.guardado);
  estado.guardado = window.setTimeout(guardarBorrador, 500);
}

// Se ejecuta cuando el alumno cambia una respuesta: la anota, actualiza el progreso y programa el guardado
function alCambiarRespuesta(numero, campo, valor) {
  if (campo === null) { estado.respuestas[numero] = valor; } else { estado.respuestas[numero][campo] = valor; }
  actualizarProgreso();
  programarGuardado();
}

// Crea el título de una pregunta: su número (siguiendo el orden de los bloques), su formato y los puntos que vale
function crearTituloDePregunta(pregunta) {
  return numeroVisible(pregunta) + '. ' + etiquetaDeTipo(pregunta) + ' (' + formatearPuntos(pregunta.puntos) + (pregunta.puntos === 1 ? ' punto)' : ' puntos)');
}

// Crea una pregunta de test: el enunciado y cuatro opciones A, B, C y D para elegir una
function crearPreguntaTest(pregunta) {
  const conjunto = crearNodo('fieldset', 'pregunta');
  conjunto.appendChild(crearNodo('legend', '', crearTituloDePregunta(pregunta)));
  conjunto.appendChild(crearNodo('p', 'nota', textoContenido('elige-la-unica-respuesta-correcta')));
  conjunto.appendChild(crearNodo('p', 'enunciado', pregunta.enunciado));
  const opciones = crearNodo('div', 'opciones');
  pregunta.opciones.forEach(function (texto, indice) {
    const letra = letraDeOpcion(indice);
    const etiqueta = crearNodo('label', 'opcion');
    const boton = document.createElement('input');
    boton.type = 'radio';
    boton.name = 'pregunta-' + pregunta.numero;
    boton.value = letra;
    boton.checked = (estado.respuestas[pregunta.numero] === letra);
    boton.addEventListener('change', function () { alCambiarRespuesta(pregunta.numero, null, letra); });
    etiqueta.appendChild(boton);
    etiqueta.appendChild(crearNodo('span', '', letra + ') ' + texto));
    opciones.appendChild(etiqueta);
  });
  conjunto.appendChild(opciones);
  return conjunto;
}

// Crea una pregunta de verdadero o falso: la afirmación y dos opciones
function crearPreguntaVerdaderoFalso(pregunta) {
  const conjunto = crearNodo('fieldset', 'pregunta');
  conjunto.appendChild(crearNodo('legend', '', crearTituloDePregunta(pregunta)));
  conjunto.appendChild(crearNodo('p', 'nota', textoContenido('marca-si-la-afirmacion-es-verdadera-o')));
  conjunto.appendChild(crearNodo('p', 'enunciado', pregunta.enunciado));
  const opciones = crearNodo('div', textoContenido('opciones-opciones-vf'));
  [['V', 'Verdadero'], ['F', 'Falso']].forEach(function (par) {
    const etiqueta = crearNodo('label', 'opcion');
    const boton = document.createElement('input');
    boton.type = 'radio';
    boton.name = 'pregunta-' + pregunta.numero;
    boton.value = par[0];
    boton.checked = (estado.respuestas[pregunta.numero] === par[0]);
    boton.addEventListener('change', function () { alCambiarRespuesta(pregunta.numero, null, par[0]); });
    etiqueta.appendChild(boton);
    etiqueta.appendChild(crearNodo('span', '', par[1]));
    opciones.appendChild(etiqueta);
  });
  conjunto.appendChild(opciones);
  return conjunto;
}

// Crea una pregunta escrita: el enunciado y una caja de texto por cada campo
function crearPreguntaEscrita(pregunta) {
  const conjunto = crearNodo('fieldset', 'pregunta');
  conjunto.appendChild(crearNodo('legend', '', crearTituloDePregunta(pregunta)));
  conjunto.appendChild(crearNodo('p', 'nota', textoContenido('responde-con-frases-completas')));
  conjunto.appendChild(crearNodo('p', 'enunciado', pregunta.enunciado));
  pregunta.campos.forEach(function (campo) {
    const zona = crearNodo('div', 'campo-escrito');
    const identificador = 'pregunta-' + pregunta.numero + '-' + campo.id;
    const etiqueta = crearNodo('label', '', campo.etiqueta);
    etiqueta.setAttribute('for', identificador);
    const caja = document.createElement('textarea');
    caja.id = identificador;
    caja.maxLength = MAXIMO_TEXTO;
    caja.rows = 5;
    caja.value = estado.respuestas[pregunta.numero][campo.id];
    caja.addEventListener('input', function () { alCambiarRespuesta(pregunta.numero, campo.id, caja.value); });
    zona.appendChild(etiqueta);
    zona.appendChild(caja);
    conjunto.appendChild(zona);
  });
  return conjunto;
}

// Pinta todo el examen agrupado por bloques: cada bloque con su título, las misiones que evalúa y cuánto vale, y debajo sus preguntas
function pintarExamen() {
  const formulario = porId('formulario-examen');
  formulario.innerHTML = '';
  BLOQUES_DEL_EXAMEN.forEach(function (bloque) {
    const preguntas = preguntasDelBloque(bloque.id);
    formulario.appendChild(crearNodo('h2', '', bloque.titulo));
    formulario.appendChild(crearNodo('p', 'nota', bloque.misiones + ' · ' + preguntas.length + (preguntas.length === 1 ? ' pregunta' : ' preguntas') + ' · ' + formatearPuntos(puntosDeBloque(bloque.id)) + ' puntos'));
    preguntas.forEach(function (pregunta) {
      const crear = pregunta.tipo === 'test' ? crearPreguntaTest : (pregunta.tipo === 'vf' ? crearPreguntaVerdaderoFalso : crearPreguntaEscrita);
      formulario.appendChild(crear(pregunta));
    });
  });
  actualizarProgreso();
}

// Actualiza el cronómetro. Se calcula con la hora de inicio, no sumando segundos, así sigue bien aunque se recargue la página o el navegador se quede en segundo plano.
function actualizarCronometro() {
  const transcurridos = Math.floor((Date.now() - estado.inicio) / 1000);
  const restantes = DATOS_DEL_EXAMEN.minutos * 60 - transcurridos;
  porId('cronometro').textContent = restantes >= 0 ? formatearTiempo(restantes) : '0:00';
  const aviso = porId('aviso-tiempo');
  if (restantes <= 0 && !estado.avisado0) {
    estado.avisado0 = true;
    aviso.textContent = textoContenido('se-ha-acabado-el-tiempo-termina-la');
    aviso.hidden = false;
  } else if (restantes <= SEGUNDOS_DE_AVISO && restantes > 0 && !estado.avisado5) {
    estado.avisado5 = true;
    aviso.textContent = textoContenido('quedan-5-minutos');
    aviso.hidden = false;
  }
}

// Pone en marcha el cronómetro: lo actualiza cada segundo y lo muestra u oculta según lo que haya elegido el alumno
function iniciarCronometro() {
  porId('zona-cronometro').hidden = !estado.cronometro;
  window.clearInterval(estado.temporizador);
  actualizarCronometro();
  estado.temporizador = window.setInterval(actualizarCronometro, 1000);
}

// Detiene el cronómetro
function detenerCronometro() {
  window.clearInterval(estado.temporizador);
  estado.temporizador = null;
}

// Pasa a la pantalla del examen con los datos que haya en el estado (se usa al empezar y al continuar)
function abrirExamen() {
  prepararRespuestas();
  porId('nombre-alumno').textContent = estado.nombre + (estado.curso ? ' (' + estado.curso + ')' : '');
  porId('aviso-tiempo').hidden = true;
  estado.avisado5 = false;
  estado.avisado0 = false;
  pintarExamen();
  mostrarPantalla('pantalla-examen');
  iniciarCronometro();
}

// Empieza un examen nuevo con el nombre escrito en el formulario; si no hay nombre, avisa y no empieza
function empezarExamen(evento) {
  evento.preventDefault();
  const nombre = limpiarTexto(porId('campo-nombre').value, 60).replace(/\n/g, ' ');
  const error = porId('error-inicio');
  if (nombre === '') {
    error.textContent = textoContenido('escribe-tu-nombre-o-el-apodo-que');
    error.hidden = false;
    porId('campo-nombre').focus();
    return;
  }
  const curso = limpiarTexto(porId('campo-curso').value, 30).replace(/\n/g, ' ');
  const motivo = motivoDeDatosPersonales(nombre, true) || motivoDeDatosPersonales(curso, false);
  if (motivo !== '') {
    error.textContent = motivo;
    error.hidden = false;
    porId('campo-nombre').focus();
    return;
  }
  error.hidden = true;
  estado.nombre = nombre;
  estado.curso = curso;
  estado.cronometro = porId('casilla-cronometro').checked;
  estado.inicio = Date.now();
  estado.respuestas = {};
  guardarBorrador();
  abrirExamen();
}

// Comprueba que un borrador guardado tiene la forma esperada (por si alguien tocó el almacenamiento) y devuelve sus datos limpios o null
function leerBorradorValido() {
  const borrador = leerAlmacenado(CLAVE_BORRADOR);
  if (borrador && Number.isFinite(borrador.guardadoEn) && Date.now() - borrador.guardadoEn > MILISEGUNDOS_CADUCIDAD) { borrarAlmacenado(CLAVE_BORRADOR); return null; }
  if (!borrador || typeof borrador.nombre !== 'string' || borrador.nombre.trim() === '' || !Number.isFinite(borrador.inicio) || typeof borrador.respuestas !== 'object' || borrador.respuestas === null) { return null; }
  const respuestas = {};
  PREGUNTAS_DEL_EXAMEN.forEach(function (pregunta) {
    const valor = borrador.respuestas[pregunta.numero];
    if (pregunta.tipo === 'test') { respuestas[pregunta.numero] = (typeof valor === 'string' && /^[A-D]$/.test(valor)) ? valor : ''; }
    else if (pregunta.tipo === 'vf') { respuestas[pregunta.numero] = (valor === 'V' || valor === 'F') ? valor : ''; }
    else {
      const objeto = (valor && typeof valor === 'object') ? valor : {};
      const campos = {};
      pregunta.campos.forEach(function (campo) { campos[campo.id] = limpiarTexto(objeto[campo.id], MAXIMO_TEXTO); });
      respuestas[pregunta.numero] = campos;
    }
  });
  return { nombre: limpiarTexto(borrador.nombre, 60), curso: limpiarTexto(borrador.curso, 30), inicio: borrador.inicio, cronometro: borrador.cronometro !== false, respuestas: respuestas };
}

// Continúa el examen guardado en este navegador
function continuarExamen() {
  const borrador = leerBorradorValido();
  if (!borrador) { porId('aviso-borrador').hidden = true; return; }
  estado.nombre = borrador.nombre;
  estado.curso = borrador.curso;
  estado.inicio = borrador.inicio;
  estado.cronometro = borrador.cronometro;
  estado.respuestas = borrador.respuestas;
  abrirExamen();
}

// Descarta el examen guardado y vuelve a mostrar el formulario vacío
function descartarBorrador() {
  borrarAlmacenado(CLAVE_BORRADOR);
  porId('aviso-borrador').hidden = true;
  porId('campo-nombre').focus();
}

// Abre la ventana de confirmación de la entrega, diciendo cuántas preguntas faltan por contestar
function pedirEntrega() {
  // Se avisa con los números que se ven en pantalla (los del orden de los bloques), de menor a mayor
  const faltan = preguntasSinContestar().map(function (numero) { return numeroVisible(buscarPregunta(numero)); }).sort(function (a, b) { return a - b; });
  porId('texto-dialogo-entrega').textContent = faltan.length === 0
    ? textoContenido('has-contestado-todas-las-preguntas-cuando-entregues')
    : textoContenido('te-quedan') + faltan.length + (faltan.length === 1 ? ' pregunta' : ' preguntas') + textoContenido('trozo-sin-contestar') + faltan.join(', ') + textoContenido('cuando-entregues-no-podras-cambiar-las-respuestas');
  abrirDialogo('dialogo-entrega');
}

// Entrega el examen: construye el archivo, lo guarda en este navegador, para el cronómetro y muestra la pantalla final
function entregarExamen() {
  cerrarDialogo('dialogo-entrega');
  window.clearTimeout(estado.guardado);
  detenerCronometro();
  estado.entrega = construirEntrega({ nombre: estado.nombre, curso: estado.curso }, estado.respuestas, estado.inicio, Date.now());
  guardarAlmacenado(CLAVE_ENTREGA, estado.entrega);
  borrarAlmacenado(CLAVE_BORRADOR);
  pintarPantallaFinal();
}

// Pinta la pantalla final con el resumen de lo entregado y el contenido del archivo
function pintarPantallaFinal() {
  const entrega = estado.entrega;
  const total = PREGUNTAS_DEL_EXAMEN.length;
  const contestadas = PREGUNTAS_DEL_EXAMEN.filter(function (pregunta) {
    const valor = entrega.respuestas[pregunta.numero];
    return typeof valor === 'string' ? valor !== '' : Object.keys(valor).some(function (campo) { return String(valor[campo]).trim() !== ''; });
  }).length;
  porId('resumen-final').textContent = entrega.alumno.nombre + textoContenido('has-contestado') + contestadas + ' de ' + total + textoContenido('trozo-preguntas-en') + formatearTiempo(entrega.segundos) + ' minutos.';
  porId('contenido-entrega').value = JSON.stringify(entrega, null, 2);
  porId('contenido-entrega').hidden = true;
  porId('estado-copia').textContent = '';
  // Un examen al día: el botón de empezar otro solo funciona a partir de mañana
  const puede = puedeEmpezarOtroExamen();
  porId('boton-otro').disabled = !puede;
  porId('nota-otro-examen').hidden = puede;
  mostrarPantalla('pantalla-final');
}

// Descarga el archivo de entrega
function descargarEntrega() {
  descargarTexto(nombreDeArchivo(estado.entrega.alumno.nombre), JSON.stringify(estado.entrega, null, 2), 'application/json', false);
}

// Copia el contenido del archivo de entrega y avisa de si ha podido
function copiarEntrega() {
  copiarAlPortapapeles(porId('contenido-entrega').value, porId('contenido-entrega')).then(function (copiado) {
    porId('estado-copia').textContent = copiado ? 'Copiado.' : textoContenido('no-he-podido-copiarlo-solo-esta-seleccionado');
  });
}

// Solo se puede hacer un examen al día: se puede empezar otro únicamente si hoy es una fecha POSTERIOR a la de la entrega. Se compara con «posterior» y no con
// «distinta» para que atrasar el reloj del dispositivo no sirva para repetirlo.
function puedeEmpezarOtroExamen() {
  if (!estado.entrega) { return true; }
  return fechaLocalDe(Date.now()) > fechaLocalDe(estado.entrega.fin);
}

// Borra el examen entregado de este navegador y vuelve a la pantalla de inicio (solo si ya es otro día)
function empezarOtroExamen() {
  if (!puedeEmpezarOtroExamen()) { cerrarDialogo('dialogo-reiniciar'); return; }
  cerrarDialogo('dialogo-reiniciar');
  borrarAlmacenado(CLAVE_ENTREGA);
  borrarAlmacenado(CLAVE_BORRADOR);
  estado.entrega = null;
  estado.respuestas = {};
  porId('campo-nombre').value = '';
  porId('campo-curso').value = '';
  porId('aviso-borrador').hidden = true;
  mostrarPantalla('pantalla-inicio');
}

// Borra la entrega guardada en este dispositivo y vuelve al inicio (PRIV-02).
function borrarEntregaGuardada() {
  borrarAlmacenado(CLAVE_ENTREGA);
  borrarAlmacenado(CLAVE_BORRADOR);
  estado.entrega = null;
  estado.respuestas = {};
  mostrarPantalla('pantalla-inicio');
}

// Prepara la página: engancha los botones y muestra la pantalla que toque (examen entregado, examen empezado o inicio)
function iniciar() {
  porId('nota-orden-examen').textContent = DATOS_DEL_EXAMEN.notaOrden;
  porId('formulario-inicio').addEventListener('submit', empezarExamen);
  porId('boton-continuar').addEventListener('click', continuarExamen);
  porId('boton-descartar').addEventListener('click', descartarBorrador);
  porId('boton-entregar').addEventListener('click', pedirEntrega);
  porId('boton-seguir').addEventListener('click', function () { cerrarDialogo('dialogo-entrega'); });
  porId('boton-confirmar-entrega').addEventListener('click', entregarExamen);
  porId('boton-descargar').addEventListener('click', descargarEntrega);
  porId('boton-copiar').addEventListener('click', copiarEntrega);
  porId('boton-otro').addEventListener('click', function () { if (puedeEmpezarOtroExamen()) { abrirDialogo('dialogo-reiniciar'); } });
  porId('boton-no-reiniciar').addEventListener('click', function () { cerrarDialogo('dialogo-reiniciar'); });
  porId('boton-si-reiniciar').addEventListener('click', empezarOtroExamen);
  porId('boton-borrar-entrega').addEventListener('click', borrarEntregaGuardada);
  // Si el navegador se cierra sin querer, lo último que se ha escrito se guarda igualmente
  window.addEventListener('pagehide', function () { if (estado.temporizador !== null) { guardarBorrador(); } });

  const entregaGuardada = leerAlmacenado(CLAVE_ENTREGA);
  if (entregaGuardada && Number.isFinite(entregaGuardada.fin) && Date.now() - entregaGuardada.fin > MILISEGUNDOS_CADUCIDAD) { borrarAlmacenado(CLAVE_ENTREGA); }
  const entrega = validarEntrega(leerAlmacenado(CLAVE_ENTREGA));
  if (entrega.entrega) {
    // Ya hay un examen entregado en este navegador: se vuelve a ofrecer su archivo
    estado.entrega = leerAlmacenado(CLAVE_ENTREGA);
    pintarPantallaFinal();
    return;
  }
  const borrador = leerBorradorValido();
  if (borrador) {
    porId('texto-borrador').textContent = textoContenido('hay-un-examen-empezado-a-nombre-de') + borrador.nombre + textoContenido('quieres-continuarlo');
    porId('aviso-borrador').hidden = false;
  }
}

iniciar();

// Alternativa para navegadores antiguos sin :has(): marca con clases la opción elegida y la que tiene el foco del teclado (el CSS usa :has() cuando existe)
(function () {
  // Devuelve la etiqueta que envuelve a una entrada de opción (radio o casilla), o null si no está dentro de ninguna.
  function etiquetaDe(entrada) { return entrada.closest(textoContenido('label-examen-opcion-label-opcion-label-nivel')); }
  // Marca con la clase «marcada» la etiqueta de cada opción elegida y desmarca las demás.
  function refrescarTodo() {
    document.querySelectorAll(textoContenido('input-type-radio-input-type-checkbox')).forEach(function (entrada) {
      const etiqueta = etiquetaDe(entrada);
      if (etiqueta) { etiqueta.classList.toggle('marcada', entrada.checked); }
    });
  }
  let pendiente = false;
  // Pide un refresco de marcas en el siguiente fotograma; si ya hay uno pendiente, no encola otro.
  function pedirRefresco() { if (pendiente) { return; } pendiente = true; requestAnimationFrame(function () { pendiente = false; refrescarTodo(); }); }
  document.addEventListener('change', function (evento) { if (evento.target && evento.target.tagName === 'INPUT') { refrescarTodo(); } });
  document.addEventListener('focusin', function (evento) {
    const entrada = evento.target; const etiqueta = entrada && entrada.tagName === 'INPUT' ? etiquetaDe(entrada) : null;
    if (!etiqueta) { return; }
    let visible = true; try { visible = entrada.matches(':focus-visible'); } catch (error) { visible = true; }
    etiqueta.classList.toggle('con-foco', visible);
  });
  document.addEventListener('focusout', function (evento) {
    const etiqueta = evento.target && evento.target.tagName === 'INPUT' ? etiquetaDe(evento.target) : null;
    if (etiqueta) { etiqueta.classList.remove('con-foco'); }
  });
  if (window.MutationObserver) { new MutationObserver(pedirRefresco).observe(document.documentElement, { childList: true, subtree: true }); }
})();
