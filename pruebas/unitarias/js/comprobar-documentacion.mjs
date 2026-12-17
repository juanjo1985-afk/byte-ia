// Comprobador de documentación del JavaScript de Byte IA Academy.
//
// Uso:
//   node pruebas/unitarias/js/comprobar-documentacion.mjs [directorio]
//
// Sin argumentos revisa fuente/js/ (ruta deducida desde este archivo).
// Sale con código 1 si algún archivo no empieza con una cabecera en
// comentario o si alguna función con nombre no lleva un comentario o
// bloque JSDoc inmediatamente antes de su definición. En caso contrario
// imprime el recuento y sale con código 0. Solo usa la biblioteca
// estándar de Node; no forma parte de la web publicada.
//
// Qué cuenta como «función con nombre» (heurística):
//   - Declaraciones:            function nombre(...) { ... }
//   - Asignadas a una variable: const nombre = function (...) { ... }
//                               const nombre = (...) => { ... }
//   - Asignadas a una propiedad: objeto.nombre = function (...) { ... }
//   - Propiedades de objeto:     { nombre: function (...) { ... } }
//                                { nombre: (...) => { ... } }
//   - Métodos abreviados:        { nombre(...) { ... } }  (también
//     async, get, set y generadores con *), en objetos y en clases.
// Las funciones anónimas pasadas como argumento (manejadores de eventos,
// devoluciones de llamada de forEach, then, etc.) no cuentan: no tienen
// nombre propio que documentar y su sentido lo da el código que las pasa.
//
// Qué cuenta como «documentada»: un comentario de línea (//) o de bloque
// (/* ... */ o /** ... */) que termina justo antes de donde empieza la
// definición, sin nada entre medias salvo espacios y saltos de línea.
// En «const nombre = function» la definición empieza en «const»; en una
// asignación, en el lado izquierdo; en una propiedad o método, en su
// nombre. Un comentario de grupo varias líneas más arriba no basta:
// cada función lleva el suyo pegado.
//
// Cómo funciona: primero enmascara cadenas de texto, plantillas y
// expresiones regulares (sustituye su contenido por espacios, conservando
// posiciones y saltos de línea) y anota dónde están los comentarios;
// después busca las definiciones con expresiones regulares sobre el
// código enmascarado y comprueba el comentario previo de cada una. Así,
// un «function» dentro de una cadena o de un comentario no cuenta.
//
// Límites conocidos de la heurística:
//   - Distingue una expresión regular de una división por el carácter
//     significativo anterior (tras un identificador, un número, «)» o
//     «]» supone división). Es la regla habitual y basta para este
//     código, pero una regex justo tras una palabra clave como «return»
//     se trata como regex y tras «++» podría confundirse.
//   - No sigue declaraciones múltiples con comas («let a = 1,
//     b = function () {}» solo detecta la primera si va tras let/var/
//     const; la segunda se detecta como asignación, así que también
//     cuenta, pero su comentario debe ir pegado a «b»).
//   - Un valor por defecto con función en un parámetro
//     («function f(g = () => {})») se detectaría como función asignada
//     llamada «g». En fuente/js no hay ninguno.
//   - No comprueba la calidad ni el idioma del comentario, solo que
//     exista y esté pegado a la definición. Eso se revisa a mano.
//   - Las plantillas con interpolaciones anidadas se enmascaran enteras,
//     incluidas las funciones que pudiera haber dentro de un ${...}:
//     en fuente/js no hay ninguna.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const DIRECTORIO_POR_DEFECTO = resolve(AQUI, '..', '..', '..', 'fuente', 'js');

/**
 * Enmascara cadenas, plantillas y expresiones regulares de un código
 * fuente y recoge los comentarios. Devuelve el código enmascarado (misma
 * longitud y mismos saltos de línea que el original, para que las
 * posiciones y los números de línea coincidan) y la lista de comentarios
 * con su inicio y su fin.
 */
function enmascarar(texto) {
  const salida = texto.split('');
  const comentarios = [];
  // Sustituye un tramo por espacios sin tocar los saltos de línea.
  const tapar = (desde, hasta) => {
    for (let i = desde; i < hasta; i++) {
      if (salida[i] !== '\n') { salida[i] = ' '; }
    }
  };
  // Último carácter significativo visto en código (para regex/división).
  let anterior = '';
  let i = 0;
  while (i < texto.length) {
    const c = texto[i];
    const siguiente = texto[i + 1] || '';
    if (c === '/' && siguiente === '/') {
      let fin = texto.indexOf('\n', i);
      if (fin === -1) { fin = texto.length; }
      comentarios.push({ inicio: i, fin });
      tapar(i, fin);
      i = fin;
    } else if (c === '/' && siguiente === '*') {
      let fin = texto.indexOf('*/', i + 2);
      fin = fin === -1 ? texto.length : fin + 2;
      comentarios.push({ inicio: i, fin });
      tapar(i, fin);
      i = fin;
    } else if (c === "'" || c === '"' || c === '`') {
      // Cadena o plantilla: hasta la comilla de cierre sin escapar.
      // En plantillas, las interpolaciones ${...} se tapan enteras.
      let j = i + 1;
      while (j < texto.length) {
        if (texto[j] === '\\') { j += 2; continue; }
        if (c === '`' && texto[j] === '$' && texto[j + 1] === '{') {
          let profundidad = 1;
          j += 2;
          while (j < texto.length && profundidad > 0) {
            if (texto[j] === '{') { profundidad++; }
            else if (texto[j] === '}') { profundidad--; }
            j++;
          }
          continue;
        }
        if (texto[j] === c) { j++; break; }
        if (c !== '`' && texto[j] === '\n') { break; }
        j++;
      }
      tapar(i, j);
      anterior = c;
      i = j;
    } else if (c === '/' && !/[\w$)\]]/.test(anterior)) {
      // Expresión regular: hasta el cierre sin escapar, fuera de [ ].
      let j = i + 1;
      let enClase = false;
      while (j < texto.length) {
        if (texto[j] === '\\') { j += 2; continue; }
        if (texto[j] === '[') { enClase = true; }
        else if (texto[j] === ']') { enClase = false; }
        else if (texto[j] === '/' && !enClase) { j++; break; }
        else if (texto[j] === '\n') { break; }
        j++;
      }
      while (j < texto.length && /[a-z]/i.test(texto[j])) { j++; }
      tapar(i, j);
      anterior = '/';
      i = j;
    } else {
      if (!/\s/.test(c)) { anterior = c; }
      i++;
    }
  }
  return { codigo: salida.join(''), comentarios };
}

const IDENTIFICADOR = '[A-Za-z_$][A-Za-z0-9_$]*';
// Una función anónima o con nombre interno, o una flecha, como valor.
const VALOR_FUNCION = '(?:async\\s+)?(?:function\\s*\\*?\\s*(?:' + IDENTIFICADOR + '\\s*)?\\(|' +
  '\\([^()]*\\)\\s*=>|' + IDENTIFICADOR + '\\s*=>)';

/**
 * Busca las funciones con nombre en el código enmascarado. Cada hallazgo
 * lleva el nombre, dónde empieza su definición (para buscar el
 * comentario previo) y una posición clave para no contar dos veces la
 * misma función cuando encaja en varios patrones.
 */
function buscarFunciones(codigo) {
  const hallazgos = [];
  // Añade un hallazgo a la lista.
  const anadir = (nombre, inicio, clave) => {
    hallazgos.push({ nombre, inicio, clave });
  };
  let coincidencia;

  // Declaraciones: «function nombre(» al principio de una línea o tras
  // «{», «}» o «;» (no tras «=», «:», «(», «,» o «return», que sería
  // una expresión; esas las recogen los patrones siguientes).
  const declaracion = new RegExp(
    '(^|[;{}])\\s*(async\\s+)?function\\s*\\*?\\s*(' + IDENTIFICADOR + ')\\s*\\(', 'gm');
  while ((coincidencia = declaracion.exec(codigo)) !== null) {
    const inicio = coincidencia.index + coincidencia[0].indexOf(
      coincidencia[2] ? 'async' : 'function');
    anadir(coincidencia[3], inicio, inicio);
  }

  // Asignadas a variable: «var/let/const nombre = function/flecha».
  const declarador = new RegExp(
    '\\b(var|let|const)\\s+(' + IDENTIFICADOR + ')\\s*=\\s*' + VALOR_FUNCION, 'g');
  while ((coincidencia = declarador.exec(codigo)) !== null) {
    anadir(coincidencia[2], coincidencia.index, coincidencia.index);
  }

  // Asignadas a una propiedad o a un nombre suelto:
  // «objeto.nombre = function/flecha», «nombre = function/flecha».
  // La clave es la posición del «=», para no duplicar el declarador.
  const asignacion = new RegExp(
    '(?<![\\w$.])((?:' + IDENTIFICADOR + '\\s*\\.\\s*)*(' + IDENTIFICADOR + '))' +
    '\\s*=(?![=>])\\s*' + VALOR_FUNCION, 'g');
  while ((coincidencia = asignacion.exec(codigo)) !== null) {
    // Si va tras var/let/const ya lo contó el patrón de declarador.
    if (/\b(?:var|let|const)\s+$/.test(codigo.slice(0, coincidencia.index))) {
      continue;
    }
    const posicionIgual = coincidencia.index + coincidencia[1].length;
    anadir(coincidencia[2], coincidencia.index, posicionIgual);
  }

  // Propiedades de objeto: «nombre: function/flecha» tras «{», «,» o
  // al principio de una línea.
  const propiedad = new RegExp(
    '(^|[{,])\\s*(' + IDENTIFICADOR + ')\\s*:\\s*' + VALOR_FUNCION, 'gm');
  while ((coincidencia = propiedad.exec(codigo)) !== null) {
    const inicio = coincidencia.index + coincidencia[0].indexOf(coincidencia[2]);
    anadir(coincidencia[2], inicio, inicio);
  }

  // Métodos abreviados: «nombre(...) {» tras «{», «,», «}», «;» o al
  // principio de una línea, sin ser palabra clave ni declaración.
  const PALABRAS_CLAVE = new Set([
    'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'catch',
    'function', 'return', 'new', 'typeof', 'delete', 'void', 'in', 'of',
    'instanceof', 'yield', 'await', 'var', 'let', 'const', 'class',
    'extends', 'super', 'this', 'throw', 'with'
  ]);
  const metodo = new RegExp(
    '(^|[{,};])\\s*((?:async\\s+|get\\s+|set\\s+|\\*\\s*)?)(' + IDENTIFICADOR + ')' +
    '\\s*\\([^()]*\\)\\s*\\{', 'gm');
  while ((coincidencia = metodo.exec(codigo)) !== null) {
    if (PALABRAS_CLAVE.has(coincidencia[3])) { continue; }
    const inicio = coincidencia.index +
      coincidencia[0].indexOf(coincidencia[2] || coincidencia[3]);
    anadir(coincidencia[3], inicio, inicio);
  }

  // Sin duplicados: misma clave o mismo inicio y nombre.
  const vistos = new Set();
  return hallazgos.filter((hallazgo) => {
    const huella = hallazgo.clave + ':' + hallazgo.nombre;
    if (vistos.has(huella)) { return false; }
    vistos.add(huella);
    return true;
  }).sort((a, b) => a.inicio - b.inicio);
}

/**
 * Indica si hay un comentario que termina justo antes de «inicio», con
 * solo espacios y saltos de línea entre medias.
 */
function tieneComentarioPrevio(texto, comentarios, inicio) {
  return comentarios.some((comentario) =>
    comentario.fin <= inicio &&
    /^\s*$/.test(texto.slice(comentario.fin, inicio)));
}

/** Número de línea (desde 1) de una posición del texto. */
function lineaDe(texto, posicion) {
  return texto.slice(0, posicion).split('\n').length;
}

/** Revisa un archivo: cabecera inicial y funciones documentadas. */
function revisarArchivo(ruta) {
  const texto = readFileSync(ruta, 'utf8');
  const { codigo, comentarios } = enmascarar(texto);
  const problemas = [];
  const primerCodigo = codigo.search(/[^\s;]/); // el «use strict» inicial no cuenta
  const tieneCabecera = comentarios.some((comentario) =>
    primerCodigo === -1 || comentario.inicio < primerCodigo);
  if (!tieneCabecera) {
    problemas.push('sin cabecera de módulo en comentario al principio');
  }
  const funciones = buscarFunciones(codigo);
  const sinDocumentar = funciones.filter((funcion) =>
    !tieneComentarioPrevio(texto, comentarios, funcion.inicio));
  for (const funcion of sinDocumentar) {
    problemas.push('línea ' + lineaDe(texto, funcion.inicio) + ': ' +
      funcion.nombre + ' sin comentario previo');
  }
  return { total: funciones.length, sinDocumentar: sinDocumentar.length, problemas };
}

/** Punto de entrada: revisa los directorios y resume. */
function principal() {
  // Sin argumentos: fuente/js/, herramientas/*.js y este propio comprobador
  // (TEC-09). Con argumentos, los directorios indicados.
  const directorios = process.argv.length > 2
    ? process.argv.slice(2).map((argumento) => resolve(argumento))
    : [DIRECTORIO_POR_DEFECTO, resolve(AQUI, '..', '..', '..', 'herramientas')];
  const archivos = directorios.flatMap((directorio) =>
    readdirSync(directorio)
      .filter((nombre) => nombre.endsWith('.js'))
      .sort()
      .map((nombre) => join(directorio, nombre)));
  if (process.argv.length <= 2) { archivos.push(fileURLToPath(import.meta.url)); }
  let totalFunciones = 0;
  let totalSinDocumentar = 0;
  let totalProblemas = 0;
  for (const ruta of archivos) {
    const nombre = ruta.split('/').pop();
    const resultado = revisarArchivo(ruta);
    totalFunciones += resultado.total;
    totalSinDocumentar += resultado.sinDocumentar;
    totalProblemas += resultado.problemas.length;
    console.log(nombre + ': ' + resultado.total +
      ' funciones con nombre, ' + resultado.sinDocumentar +
      ' sin documentar');
    for (const problema of resultado.problemas) {
      console.log('  ' + problema);
    }
  }
  console.log('TOTAL: ' + archivos.length + ' archivos, ' +
    totalFunciones + ' funciones con nombre, ' + totalSinDocumentar +
    ' sin documentar');
  if (totalProblemas > 0) {
    console.log('FALLA: quedan funciones sin documentar o archivos ' +
      'sin cabecera (ver arriba).');
    process.exitCode = 1;
  } else {
    console.log('PASA: todas las funciones con nombre llevan su ' +
      'comentario previo y cada archivo su cabecera.');
  }
}

principal();
