/* =====================================================================
   EXAMEN (docente): cargar las entregas, corregir el test automáticamente y las respuestas escritas con rúbrica asistida
   ===================================================================== */

// Clave de localStorage donde se guardan las entregas cargadas y las correcciones, para no perder el trabajo al recargar
const CLAVE_CORRECCION = 'byte-ia-correccion';

// Un archivo de entrega no debería pasar de 1 MB (22 respuestas de 4000 caracteres como mucho ocupan unos 100 KB)
const MAXIMO_BYTES_ARCHIVO = 1048576;

// Máximo de alumnos que se pueden tener cargados a la vez
const MAXIMO_ALUMNOS = 200;

// Estado de la página: la lista de alumnos (cada uno con su entrega, sus criterios confirmados y su comentario) y cuál se está corrigiendo
const estado = { alumnos: [], activo: '' };

// Identificador de un criterio dentro de la corrección de un alumno: «15:c1»
function claveDeCriterio(pregunta, criterio) {
  return pregunta.numero + ':' + criterio.id;
}

// Devuelve la lista de criterios de todas las preguntas escritas, cada uno con su pregunta
function todosLosCriterios() {
  const lista = [];
  PREGUNTAS_DEL_EXAMEN.filter(function (pregunta) { return pregunta.tipo === 'escrita'; }).forEach(function (pregunta) {
    CLAVES_DEL_EXAMEN[pregunta.numero].criterios.forEach(function (criterio) { lista.push({ pregunta: pregunta, criterio: criterio }); });
  });
  return lista;
}

// Limpia las correcciones guardadas: solo se conservan los criterios que existen y con un nivel que ese criterio admite
function sanearCorreccion(bruta) {
  const limpia = {};
  const objeto = (bruta && typeof bruta === 'object') ? bruta : {};
  todosLosCriterios().forEach(function (par) {
    const clave = claveDeCriterio(par.pregunta, par.criterio);
    if (typeof objeto[clave] === 'number' && par.criterio.niveles.indexOf(objeto[clave]) >= 0) { limpia[clave] = objeto[clave]; }
  });
  return limpia;
}

// Lee del navegador las entregas y correcciones guardadas, volviendo a validarlas por si alguien tocó el almacenamiento
function leerEstado() {
  const guardado = leerAlmacenado(CLAVE_CORRECCION);
  const lista = (guardado && Array.isArray(guardado.alumnos)) ? guardado.alumnos : [];
  return lista.slice(0, MAXIMO_ALUMNOS).map(function (registro) {
    const entrega = (registro && registro.entrega) ? registro.entrega : {};
    const validada = validarEntrega({ formato: DATOS_DEL_EXAMEN.formato, version: DATOS_DEL_EXAMEN.version, alumno: { nombre: entrega.nombre, curso: entrega.curso },
                                      inicio: entrega.inicio, fin: entrega.fin, segundos: entrega.segundos, respuestas: entrega.respuestas });
    if (!validada.entrega) { return null; }
    return { entrega: validada.entrega, correccion: sanearCorreccion(registro.correccion), comentario: limpiarTexto(registro.comentario, 1000) };
  }).filter(Boolean);
}

// Guarda en el navegador las entregas y las correcciones
function guardarEstado() {
  guardarAlmacenado(CLAVE_CORRECCION, { alumnos: estado.alumnos });
}

// Busca un alumno por el identificador de su entrega
function buscarAlumno(identificador) {
  return estado.alumnos.find(function (alumno) { return alumno.entrega.id === identificador; }) || null;
}

// Añade una entrega a la lista si es válida. Devuelve { correcto, texto } con el resultado para mostrárselo al docente.
function incorporarEntrega(bruto, etiqueta) {
  const resultado = validarEntrega(bruto);
  if (!resultado.entrega) { return { correcto: false, texto: etiqueta + ': ' + resultado.errores[0] }; }
  if (estado.alumnos.length >= MAXIMO_ALUMNOS) { return { correcto: false, texto: etiqueta + textoContenido('ya-hay') + MAXIMO_ALUMNOS + textoContenido('trozo-entregas-cargadas-que-es-el-maximo') }; }
  if (buscarAlumno(resultado.entrega.id)) { return { correcto: false, texto: etiqueta + textoContenido('la-entrega-de') + resultado.entrega.nombre + textoContenido('trozo-ya-estaba-cargada') }; }
  estado.alumnos.push({ entrega: resultado.entrega, correccion: {}, comentario: '' });
  return { correcto: true, texto: etiqueta + textoContenido('cargada-la-entrega-de') + resultado.entrega.nombre + '.' };
}

// Interpreta un texto como entrega: lo convierte desde JSON y lo incorpora; si el texto no es JSON válido, lo dice
function incorporarTexto(texto, etiqueta) {
  let bruto = null;
  try { bruto = JSON.parse(texto); } catch (error) { return { correcto: false, texto: etiqueta + textoContenido('no-es-un-archivo-json-valido') }; }
  return incorporarEntrega(bruto, etiqueta);
}

// Lee un archivo seleccionado y devuelve una promesa con { correcto, texto } de haberlo incorporado
function leerArchivo(archivo) {
  return new Promise(function (resolver) {
    if (archivo.size > MAXIMO_BYTES_ARCHIVO) { resolver({ correcto: false, texto: archivo.name + textoContenido('pesa-demasiado-para-ser-una-entrega-maximo') }); return; }
    const lector = new FileReader();
    // Al terminar de leer el archivo, incorpora su texto como entrega y resuelve la promesa con el resultado.
    lector.onload = function () { resolver(incorporarTexto(String(lector.result), archivo.name)); };
    // Si la lectura del archivo falla, resuelve la promesa con un mensaje de error con su nombre.
    lector.onerror = function () { resolver({ correcto: false, texto: archivo.name + textoContenido('no-se-ha-podido-leer') }); };
    lector.readAsText(archivo);
  });
}

// Muestra los resultados de una carga: un resumen y una línea por cada archivo (en rojo los que han fallado)
function pintarMensajes(resultados) {
  const zona = porId('mensajes-carga');
  zona.innerHTML = '';
  const buenos = resultados.filter(function (resultado) { return resultado.correcto; }).length;
  zona.appendChild(crearNodo('p', '', buenos + (buenos === 1 ? textoContenido('trozo-entrega-cargada') : textoContenido('trozo-entregas-cargadas')) + ', ' + (resultados.length - buenos) + textoContenido('trozo-con-problemas')));
  resultados.forEach(function (resultado) { zona.appendChild(crearNodo('p', resultado.correcto ? 'nota' : 'error', resultado.texto)); });
}

// Carga los archivos elegidos uno detrás de otro, guarda y vuelve a pintar la lista
function cargarArchivos(archivos) {
  if (archivos.length === 0) { return Promise.resolve(); }
  const resultados = [];
  // Se encadenan para que las entregas se añadan en el orden en que se eligieron y no se pisen
  return archivos.reduce(function (cadena, archivo) {
    return cadena.then(function () { return leerArchivo(archivo).then(function (resultado) { resultados.push(resultado); }); });
  }, Promise.resolve()).then(function () {
    guardarEstado();
    pintarLista();
    pintarMensajes(resultados);
  });
}

// Carga el contenido de una entrega pegado en la caja de texto
function cargarPegado() {
  const caja = porId('campo-pegado');
  const resultado = incorporarTexto(caja.value, textoContenido('texto-pegado'));
  if (resultado.correcto) { caja.value = ''; }
  guardarEstado();
  pintarLista();
  pintarMensajes([resultado]);
}

// Texto de una respuesta de test o de verdadero/falso con la que se pueda leer: la letra y la opción, o «Verdadero» / «Falso»; «—» si está en blanco
function describirRespuesta(pregunta, respuesta) {
  if (respuesta === '') { return '—'; }
  if (pregunta.tipo === 'vf') { return respuesta === 'V' ? 'Verdadero' : 'Falso'; }
  return respuesta + ') ' + pregunta.opciones['ABCD'.indexOf(respuesta)];
}

// Nivel que se sugiere para un criterio a partir de un texto: se cuentan los grupos de palabras que aparecen.
// Es solo una ayuda: no entiende la respuesta, solo busca palabras, y por eso nunca cuenta como nota hasta que el docente la confirma.
function sugerirNivel(criterio, texto) {
  if (limpiarTexto(texto, MAXIMO_TEXTO) === '') { return 0; }
  const normalizado = normalizarTexto(texto);
  const encontrados = criterio.grupos.filter(function (grupo) { return new RegExp(grupo).test(normalizado); }).length;
  const maximo = criterio.niveles[criterio.niveles.length - 1];
  if (criterio.modo === 'alguno') { return encontrados > 0 ? maximo : 0; }
  // Modo «contar»: con 0 grupos, el primer nivel; con 1, el segundo; y así hasta el último
  return criterio.niveles[Math.min(encontrados, criterio.niveles.length - 1)];
}

// Nivel sugerido para un criterio y un alumno concretos: se busca en el campo de la respuesta al que se refiere el criterio
function nivelSugerido(alumno, pregunta, criterio) {
  return sugerirNivel(criterio, alumno.entrega.respuestas[pregunta.numero][criterio.campo]);
}

// Calcula los puntos de un alumno: lo corregido automáticamente (test y verdadero/falso), lo confirmado por el docente en las respuestas escritas,
// y lo que sumarían las sugerencias de los criterios que aún no se han confirmado. También los reparte por bloques.
function calcularResumen(alumno) {
  const bloques = {};
  BLOQUES_DEL_EXAMEN.forEach(function (bloque) { bloques[bloque.id] = 0; });
  let objetiva = 0;
  let escritas = 0;
  let escritasConSugerencias = 0;
  const porPregunta = [];
  let criteriosTotal = 0;
  let criteriosConfirmados = 0;
  PREGUNTAS_EN_ORDEN.forEach(function (pregunta) {
    const clave = CLAVES_DEL_EXAMEN[pregunta.numero];
    if (pregunta.tipo !== 'escrita') {
      // Sin clave en el archivo privado (pregunta nueva aún no añadida allí) puntúa 0 y no rompe el resto de la corrección
      const puntos = clave && alumno.entrega.respuestas[pregunta.numero] === clave.correcta ? pregunta.puntos : 0;
      objetiva += puntos;
      bloques[pregunta.bloque] += puntos;
      porPregunta.push({ numero: pregunta.numero, bloque: pregunta.bloque, puntos: puntos, maximo: pregunta.puntos, pendientes: 0 });
      return;
    }
    let confirmados = 0;
    let sugeridos = 0;
    let pendientes = 0;
    clave.criterios.forEach(function (criterio) {
      criteriosTotal++;
      const confirmado = alumno.correccion[claveDeCriterio(pregunta, criterio)];
      if (confirmado !== undefined) { criteriosConfirmados++; confirmados += confirmado; sugeridos += confirmado; }
      else { pendientes++; sugeridos += nivelSugerido(alumno, pregunta, criterio); }
    });
    escritas += confirmados;
    escritasConSugerencias += sugeridos;
    bloques[pregunta.bloque] += confirmados;
    porPregunta.push({ numero: pregunta.numero, bloque: pregunta.bloque, puntos: redondearPuntos(confirmados), maximo: pregunta.puntos, pendientes: pendientes });
  });
  const resultado = {};
  BLOQUES_DEL_EXAMEN.forEach(function (bloque) { resultado[bloque.id] = redondearPuntos(bloques[bloque.id]); });
  return {
    bloques: resultado,
    objetiva: redondearPuntos(objetiva),
    escritas: redondearPuntos(escritas),
    nota: redondearPuntos(objetiva + escritas),
    notaConSugerencias: redondearPuntos(objetiva + escritasConSugerencias),
    criteriosTotal: criteriosTotal,
    criteriosConfirmados: criteriosConfirmados,
    completo: criteriosConfirmados === criteriosTotal,
    porPregunta: porPregunta
  };
}

// Texto del estado de la corrección de un alumno: completa o provisional (con cuántos criterios faltan)
function describirEstado(resumen) {
  const faltan = resumen.criteriosTotal - resumen.criteriosConfirmados;
  return resumen.completo ? 'Completa' : textoContenido('provisional-faltan') + faltan + (faltan === 1 ? ' criterio' : ' criterios') + textoContenido('trozo-por-confirmar');
}

// Pinta la tabla de alumnado con sus puntos y el botón para corregir a cada uno; activa o desactiva los botones de resumen y de borrado
function pintarLista() {
  const cuerpo = porId('cuerpo-alumnos');
  cuerpo.innerHTML = '';
  const hay = estado.alumnos.length > 0;
  porId('tabla-alumnos').hidden = !hay;
  porId('sin-alumnos').hidden = hay;
  porId('boton-csv').disabled = !hay;
  porId('boton-borrar-todo').disabled = !hay;
  estado.alumnos.slice().sort(function (a, b) { return a.entrega.nombre.localeCompare(b.entrega.nombre, 'es'); }).forEach(function (alumno) {
    const resumen = calcularResumen(alumno);
    const fila = document.createElement('tr');
    fila.appendChild(crearNodo('td', '', alumno.entrega.nombre));
    fila.appendChild(crearNodo('td', '', alumno.entrega.curso));
    fila.appendChild(crearNodo('td', 'numero', formatearPuntos(resumen.objetiva)));
    fila.appendChild(crearNodo('td', 'numero', formatearPuntos(resumen.escritas)));
    fila.appendChild(crearNodo('td', 'numero', formatearPuntos(resumen.nota)));
    fila.appendChild(crearNodo('td', '', describirEstado(resumen)));
    const celdaBoton = document.createElement('td');
    const boton = crearNodo('button', 'no-imprimir', 'Corregir');
    boton.type = 'button';
    boton.setAttribute('aria-label', 'Corregir a ' + alumno.entrega.nombre);
    boton.addEventListener('click', function () { abrirCorreccion(alumno.entrega.id); });
    celdaBoton.appendChild(boton);
    fila.appendChild(celdaBoton);
    cuerpo.appendChild(fila);
  });
}

// Crea la tabla con la corrección automática de las preguntas de test y de verdadero o falso: lo que respondió, la respuesta correcta y los puntos
function crearTablaObjetiva(alumno) {
  const contenedor = crearNodo('div', 'tabla-contenedor');
  const tabla = document.createElement('table');
  const cabecera = document.createElement('tr');
  ['Pregunta', 'Bloque', 'Respondió', 'Correcta', 'Puntos'].forEach(function (titulo) { cabecera.appendChild(crearNodo('th', titulo === 'Puntos' ? 'numero' : '', titulo)); });
  tabla.appendChild(cabecera);
  PREGUNTAS_EN_ORDEN.filter(function (pregunta) { return pregunta.tipo !== 'escrita'; }).forEach(function (pregunta) {
    const respuesta = alumno.entrega.respuestas[pregunta.numero];
    const clave = CLAVES_DEL_EXAMEN[pregunta.numero];
    const correcta = clave ? clave.correcta : '';
    const acierto = Boolean(clave) && respuesta === correcta;
    const fila = document.createElement('tr');
    fila.appendChild(crearNodo('td', '', String(numeroVisible(pregunta))));
    fila.appendChild(crearNodo('td', '', String(pregunta.bloque)));
    fila.appendChild(crearNodo('td', acierto ? 'acierto' : (respuesta === '' ? '' : 'fallo'), describirRespuesta(pregunta, respuesta)));
    fila.appendChild(crearNodo('td', '', clave ? describirRespuesta(pregunta, correcta) : textoContenido('falta-la-clave-en-el-archivo-del-docente')));
    fila.appendChild(crearNodo('td', 'numero', formatearPuntos(acierto ? pregunta.puntos : 0) + ' de ' + formatearPuntos(pregunta.puntos)));
    tabla.appendChild(fila);
  });
  contenedor.appendChild(tabla);
  return contenedor;
}

// Pone al día un criterio en pantalla: marca el nivel confirmado (si lo hay) y escribe si está confirmado o, si no, qué sugiere la página
function sincronizarCriterio(alumno, pregunta, criterio) {
  const nombre = 'criterio-' + pregunta.numero + '-' + criterio.id;
  const confirmado = alumno.correccion[claveDeCriterio(pregunta, criterio)];
  document.querySelectorAll('input[name="' + nombre + '"]').forEach(function (radio) { radio.checked = (confirmado !== undefined && Number(radio.value) === confirmado); });
  const texto = porId('estado-' + nombre);
  const boton = porId('sugerencia-' + nombre);
  if (confirmado !== undefined) {
    texto.textContent = 'Confirmado: ' + formatearPuntos(confirmado) + ' puntos.';
    texto.className = textoContenido('estado-criterio-confirmado');
    boton.hidden = true;
  } else {
    const sugerido = nivelSugerido(alumno, pregunta, criterio);
    texto.textContent = textoContenido('sin-confirmar-sugerencia-automatica-solo-busca-palab') + formatearPuntos(sugerido) + ' puntos.';
    texto.className = 'estado-criterio';
    boton.textContent = textoContenido('usar-la-sugerencia') + formatearPuntos(sugerido) + ')';
    boton.hidden = false;
  }
}

// El docente confirma un nivel para un criterio: se guarda, se actualiza el criterio y se recalculan los puntos
function elegirNivel(alumno, pregunta, criterio, nivel) {
  alumno.correccion[claveDeCriterio(pregunta, criterio)] = nivel;
  guardarEstado();
  sincronizarCriterio(alumno, pregunta, criterio);
  actualizarResumen(alumno);
}

// Confirma de una vez las sugerencias de todos los criterios aún sin confirmar de una pregunta (el docente puede cambiarlas después)
function aceptarSugerencias(alumno, pregunta) {
  CLAVES_DEL_EXAMEN[pregunta.numero].criterios.forEach(function (criterio) {
    if (alumno.correccion[claveDeCriterio(pregunta, criterio)] === undefined) {
      alumno.correccion[claveDeCriterio(pregunta, criterio)] = nivelSugerido(alumno, pregunta, criterio);
      sincronizarCriterio(alumno, pregunta, criterio);
    }
  });
  guardarEstado();
  actualizarResumen(alumno);
}

// Crea un criterio de corrección: su texto, los niveles de puntos para elegir, y el estado con la sugerencia
function crearCriterio(alumno, pregunta, criterio) {
  const conjunto = crearNodo('fieldset', 'criterio');
  const maximo = criterio.niveles[criterio.niveles.length - 1];
  conjunto.appendChild(crearNodo('legend', '', criterio.texto + ' (hasta ' + formatearPuntos(maximo) + ')'));
  const nombre = 'criterio-' + pregunta.numero + '-' + criterio.id;
  const niveles = crearNodo('div', 'niveles');
  criterio.niveles.forEach(function (nivel) {
    const etiqueta = crearNodo('label', 'nivel');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = nombre;
    radio.value = String(nivel);
    radio.addEventListener('change', function () { elegirNivel(alumno, pregunta, criterio, nivel); });
    etiqueta.appendChild(radio);
    etiqueta.appendChild(crearNodo('span', '', formatearPuntos(nivel)));
    niveles.appendChild(etiqueta);
  });
  conjunto.appendChild(niveles);
  const texto = crearNodo('p', 'estado-criterio');
  texto.id = 'estado-' + nombre;
  conjunto.appendChild(texto);
  const boton = crearNodo('button', '', '');
  boton.type = 'button';
  boton.id = 'sugerencia-' + nombre;
  boton.addEventListener('click', function () { elegirNivel(alumno, pregunta, criterio, nivelSugerido(alumno, pregunta, criterio)); });
  conjunto.appendChild(boton);
  return conjunto;
}

// Crea el bloque de una pregunta escrita: el enunciado, lo que respondió el alumno, la respuesta modelo y los criterios para puntuar
function crearBloqueEscrito(alumno, pregunta) {
  const bloque = crearNodo('div', 'tarjeta');
  bloque.appendChild(crearNodo('h3', '', 'Pregunta ' + numeroVisible(pregunta) + ' · Bloque ' + pregunta.bloque + ' (máximo ' + formatearPuntos(pregunta.puntos) + (pregunta.puntos === 1 ? ' punto)' : ' puntos)')));
  bloque.appendChild(crearNodo('p', '', pregunta.enunciado));
  pregunta.campos.forEach(function (campo) {
    const texto = alumno.entrega.respuestas[pregunta.numero][campo.id];
    bloque.appendChild(crearNodo('p', 'nota', campo.etiqueta));
    bloque.appendChild(crearNodo('div', 'respuesta-alumno' + (texto === '' ? ' vacia' : ''), texto === '' ? textoContenido('sin-respuesta') : texto));
  });
  const detalles = crearNodo('details');
  detalles.appendChild(crearNodo('summary', '', textoContenido('ver-la-respuesta-modelo')));
  detalles.appendChild(crearNodo('div', 'modelo', CLAVES_DEL_EXAMEN[pregunta.numero].modelo));
  bloque.appendChild(detalles);
  CLAVES_DEL_EXAMEN[pregunta.numero].criterios.forEach(function (criterio) { bloque.appendChild(crearCriterio(alumno, pregunta, criterio)); });
  const aceptar = crearNodo('button', '', textoContenido('confirmar-las-sugerencias-que-falten-en-esta'));
  aceptar.type = 'button';
  aceptar.addEventListener('click', function () { aceptarSugerencias(alumno, pregunta); });
  bloque.appendChild(aceptar);
  return bloque;
}

// Construye el informe para imprimir: datos del alumno, puntos de cada pregunta, comentario y nota
function construirInforme(alumno) {
  const resumen = calcularResumen(alumno);
  const informe = crearNodo('div', 'solo-impresion');
  informe.appendChild(crearNodo('h2', '', textoContenido('informe-de-correccion') + DATOS_DEL_EXAMEN.titulo));
  informe.appendChild(crearNodo('p', '', textoContenido('alumno-o-alumna') + alumno.entrega.nombre + (alumno.entrega.curso ? ' (' + alumno.entrega.curso + ')' : '')));
  const tabla = document.createElement('table');
  const cabecera = document.createElement('tr');
  ['Pregunta', 'Bloque', 'Puntos', 'Máximo', 'Observaciones'].forEach(function (titulo) { cabecera.appendChild(crearNodo('th', '', titulo)); });
  tabla.appendChild(cabecera);
  resumen.porPregunta.forEach(function (fila) {
    const celdas = document.createElement('tr');
    celdas.appendChild(crearNodo('td', '', String(numeroVisible(buscarPregunta(fila.numero)))));
    celdas.appendChild(crearNodo('td', '', String(fila.bloque)));
    celdas.appendChild(crearNodo('td', 'numero', formatearPuntos(fila.puntos)));
    celdas.appendChild(crearNodo('td', 'numero', formatearPuntos(fila.maximo)));
    celdas.appendChild(crearNodo('td', '', fila.pendientes > 0 ? textoContenido('sin-corregir-del-todo') + fila.pendientes + ' criterio' + (fila.pendientes === 1 ? '' : 's') + ')' : ''));
    tabla.appendChild(celdas);
  });
  informe.appendChild(tabla);
  informe.appendChild(crearNodo('p', '', 'Nota: ' + formatearPuntos(resumen.nota) + ' de ' + DATOS_DEL_EXAMEN.puntos + (resumen.completo ? '.' : textoContenido('trozo-provisional-faltan-criterios-por-confirmar'))));
  informe.appendChild(crearNodo('p', '', textoContenido('que-mide-este-informe-los-aciertos-de')));
  if (alumno.comentario) { informe.appendChild(crearNodo('p', '', textoContenido('comentario-del-docente') + alumno.comentario)); }
  return informe;
}

// Pone al día la barra de puntos de arriba y el informe de impresión con lo confirmado hasta ahora
function actualizarResumen(alumno) {
  const resumen = calcularResumen(alumno);
  const barra = porId('barra-resumen');
  barra.innerHTML = '';
  barra.appendChild(crearNodo('p', '', textoContenido('test-y-verdadero-o-falso') + formatearPuntos(resumen.objetiva) + textoContenido('trozo-de-6-puntos-correccion-automatica')));
  barra.appendChild(crearNodo('p', '', textoContenido('respuestas-escritas-confirmadas') + formatearPuntos(resumen.escritas) + textoContenido('trozo-de-4-puntos') + resumen.criteriosConfirmados + ' de ' + resumen.criteriosTotal + ' criterios).'));
  const nota = crearNodo('p', '');
  nota.appendChild(crearNodo('strong', '', textoContenido('nota-con-lo-confirmado') + formatearPuntos(resumen.nota) + ' de ' + DATOS_DEL_EXAMEN.puntos + '.'));
  if (!resumen.completo) { nota.appendChild(document.createTextNode(textoContenido('trozo-si-confirmaras-todas-las-sugerencias') + formatearPuntos(resumen.notaConSugerencias) + '.')); }
  barra.appendChild(nota);
  const zonaInforme = porId('zona-informe');
  zonaInforme.innerHTML = '';
  zonaInforme.appendChild(construirInforme(alumno));
}

// Abre la corrección de un alumno: su resumen de puntos, la corrección automática, las preguntas escritas con su rúbrica, el comentario y los botones de navegación
function abrirCorreccion(identificador) {
  const alumno = buscarAlumno(identificador);
  if (!alumno) { return; }
  estado.activo = identificador;
  const pantalla = porId('pantalla-correccion');
  pantalla.innerHTML = '';
  const contenido = crearNodo('div', 'no-imprimir');
  const navegacion = crearNodo('div', 'fila');
  [[textoContenido('volver-a-la-lista'), volverALista, false], [textoContenido('alumno-anterior'), function () { irAlVecino(-1); }, false], [textoContenido('alumno-siguiente'), function () { irAlVecino(1); }, false]].forEach(function (datos) {
    const boton = crearNodo('button', '', datos[0]);
    boton.type = 'button';
    boton.addEventListener('click', datos[1]);
    navegacion.appendChild(boton);
  });
  contenido.appendChild(navegacion);
  const titulo = crearNodo('h2', '', alumno.entrega.nombre + (alumno.entrega.curso ? ' (' + alumno.entrega.curso + ')' : ''));
  titulo.id = 'titulo-correccion';
  titulo.tabIndex = -1;
  contenido.appendChild(titulo);
  contenido.appendChild(crearNodo('p', 'nota', textoContenido('tiempo-empleado') + formatearTiempo(alumno.entrega.segundos) + ' minutos.'));
  const barra = crearNodo('div', 'barra-resumen');
  barra.id = 'barra-resumen';
  contenido.appendChild(barra);
  contenido.appendChild(crearNodo('h3', '', textoContenido('test-y-verdadero-o-falso-correccion-automatica')));
  contenido.appendChild(crearTablaObjetiva(alumno));
  contenido.appendChild(crearNodo('h3', '', textoContenido('respuestas-escritas-corrige-con-la-rubrica')));
  contenido.appendChild(crearNodo('p', 'nota', textoContenido('elige-los-puntos-de-cada-criterio-las')));
  PREGUNTAS_EN_ORDEN.filter(function (pregunta) { return pregunta.tipo === 'escrita'; }).forEach(function (pregunta) { contenido.appendChild(crearBloqueEscrito(alumno, pregunta)); });
  const campoComentario = document.createElement('div');
  campoComentario.className = 'campo';
  const etiqueta = crearNodo('label', '', textoContenido('comentario-para-el-informe-opcional'));
  etiqueta.setAttribute('for', 'campo-comentario');
  const comentario = document.createElement('textarea');
  comentario.id = 'campo-comentario';
  comentario.maxLength = 1000;
  comentario.value = alumno.comentario;
  comentario.addEventListener('input', function () { alumno.comentario = limpiarTexto(comentario.value, 1000); guardarEstado(); actualizarResumen(alumno); });
  campoComentario.appendChild(etiqueta);
  campoComentario.appendChild(comentario);
  contenido.appendChild(campoComentario);
  const imprimir = crearNodo('button', 'principal', textoContenido('imprimir-el-informe-de-este-alumno'));
  imprimir.type = 'button';
  imprimir.addEventListener('click', function () { window.print(); });
  contenido.appendChild(crearNodo('div', 'fila')).appendChild(imprimir);
  pantalla.appendChild(contenido);
  const zonaInforme = crearNodo('div', '');
  zonaInforme.id = 'zona-informe';
  pantalla.appendChild(zonaInforme);
  PREGUNTAS_DEL_EXAMEN.filter(function (pregunta) { return pregunta.tipo === 'escrita'; }).forEach(function (pregunta) {
    CLAVES_DEL_EXAMEN[pregunta.numero].criterios.forEach(function (criterio) { sincronizarCriterio(alumno, pregunta, criterio); });
  });
  actualizarResumen(alumno);
  porId('pantalla-lista').hidden = true;
  pantalla.hidden = false;
  titulo.focus();
  window.scrollTo(0, 0);
}

// Vuelve a la lista de alumnado, con los puntos al día
function volverALista() {
  estado.activo = '';
  porId('pantalla-correccion').hidden = true;
  porId('pantalla-lista').hidden = false;
  pintarLista();
  porId('titulo-lista').focus();
  window.scrollTo(0, 0);
}

// Pasa al alumno anterior (-1) o al siguiente (1) de la lista ordenada por nombre
function irAlVecino(paso) {
  const ordenados = estado.alumnos.slice().sort(function (a, b) { return a.entrega.nombre.localeCompare(b.entrega.nombre, 'es'); });
  const posicion = ordenados.findIndex(function (alumno) { return alumno.entrega.id === estado.activo; });
  const destino = ordenados[posicion + paso];
  if (destino) { abrirCorreccion(destino.entrega.id); }
}

// Descarga el resumen de la clase en CSV: una fila por alumno con los puntos de cada bloque y la nota
function descargarResumen() {
  const cabeceraBloques = BLOQUES_DEL_EXAMEN.map(function (bloque) { return bloque.titulo + ' (de ' + formatearPuntos(puntosDeBloque(bloque.id)) + ')'; });
  const filas = [['Nombre', 'Curso'].concat(cabeceraBloques, [textoContenido('nota-de-10'), 'Estado'])];
  estado.alumnos.slice().sort(function (a, b) { return a.entrega.nombre.localeCompare(b.entrega.nombre, 'es'); }).forEach(function (alumno) {
    const resumen = calcularResumen(alumno);
    const puntosPorBloque = BLOQUES_DEL_EXAMEN.map(function (bloque) { return formatearPuntos(resumen.bloques[bloque.id]); });
    filas.push([alumno.entrega.nombre, alumno.entrega.curso].concat(puntosPorBloque, [formatearPuntos(resumen.nota), describirEstado(resumen)]));
  });
  descargarTexto('resumen-examen-ia.csv', crearCSV(filas), 'text/csv', true);
}

// Borra todas las entregas y correcciones de este navegador
function borrarTodo() {
  cerrarDialogo('dialogo-borrar');
  estado.alumnos = [];
  estado.activo = '';
  borrarAlmacenado(CLAVE_CORRECCION);
  porId('mensajes-carga').innerHTML = '';
  volverALista();
}

// Prepara la página: lee lo guardado, engancha los botones y pinta la lista
function iniciar() {
  estado.alumnos = leerEstado();
  porId('campo-archivos').addEventListener('change', function (evento) {
    const archivos = Array.prototype.slice.call(evento.target.files);
    cargarArchivos(archivos).then(function () { evento.target.value = ''; });
  });
  porId('boton-cargar-pegado').addEventListener('click', cargarPegado);
  porId('boton-csv').addEventListener('click', descargarResumen);
  porId('boton-borrar-todo').addEventListener('click', function () { abrirDialogo('dialogo-borrar'); });
  porId('boton-no-borrar').addEventListener('click', function () { cerrarDialogo('dialogo-borrar'); });
  porId('boton-si-borrar').addEventListener('click', borrarTodo);
  pintarLista();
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
