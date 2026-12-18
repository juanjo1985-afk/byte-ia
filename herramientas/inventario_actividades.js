// Inventario de actividades (tarea 08): preguntas, opciones, respuestas correctas y justificaciones de juegos, minipreguntas y exámenes.
// Uso:  node herramientas/inventario_actividades.js            # escribe docs/INVENTARIO_ACTIVIDADES.md y docs/inventario_actividades.csv
//       node herramientas/inventario_actividades.js --comprobar # no escribe; sale con 1 si hay hallazgos automáticos
// Solo detecta problemas ESTRUCTURALES. La justificación pedagógica de cada respuesta la valida una persona (docente de 1.º ESO + QA).
// No cubre el chat de reglas (js_byte_cerebro.js / js_frases.js) ni las claves del examen del alumnado (docente/, privadas).
const fs = require('fs'), vm = require('vm'), path = require('path');
const { misionDeNombre, hayDuplicados, indiceMasLarga, celdaCsv } = require('./inventario_logica.js');
const RAIZ = path.resolve(__dirname, '..');
// Lee un bloque JS de fuente/js (solo para el contexto vm heredado).
const leer = f => fs.readFileSync(path.join(RAIZ, 'fuente', 'js', f), 'utf8');
const ctx = { console, document: {}, window: {}, localStorage: {} }; ctx.globalThis = ctx; vm.createContext(ctx);
// Fuente única JSON: el inventario lee contenido/, no el JS
const leerJson = f => JSON.parse(fs.readFileSync(path.join(RAIZ, 'contenido', f), 'utf8'));
const D = leerJson('es/datos.json');
const E = leerJson('es/examenes-bloque.json').EXAMENES_DE_BLOQUE;
const X = leerJson('es/examen.json').PREGUNTAS_DEL_EXAMEN;

const filas = [], hallazgos = [];
const mis = misionDeNombre;
// Anota un hallazgo estructural del inventario.
const hallazgo = (fuente, id, msg) => hallazgos.push({ fuente, id, msg });
const dup = hayDuplicados;
const larga = indiceMasLarga;
const estad = {};   // fuente -> {n, largaCorrecta}

// Una ronda de opciones: comprueba estructura y añade su fila.
function ronda(fuente, mision, i, titulo, historia, ops, explicacionRonda) {
  const id = fuente + '#' + (i + 1);
  const textos = ops.map(o => o.texto), ok = ops.map((o, k) => o.correcta ? k : -1).filter(k => k >= 0);
  if (ok.length !== 1) hallazgo(fuente, id, ok.length + ' opciones correctas (debe haber 1)');
  if (dup(textos)) hallazgo(fuente, id, 'opciones repetidas');
  ops.forEach((o, k) => { if (!o.correcta && !o.comentario && !explicacionRonda) hallazgo(fuente, id, 'la opción incorrecta ' + (k + 1) + ' no tiene comentario'); });
  const e = estad[fuente] = estad[fuente] || { n: 0, l: 0 }; e.n++; if (ok.length === 1 && larga(textos) === ok[0]) e.l++;
  if (ok.length === 1 && !(explicacionRonda || ops[ok[0]].comentario)) hallazgo(fuente, id, 'la respuesta correcta no tiene justificación');
  filas.push([fuente, mision, id, (titulo ? titulo + ' — ' : '') + (historia || ''), textos.join(' | '), ok.map(k => k + 1).join(','), explicacionRonda || (ops[ok[0]] && ops[ok[0]].comentario) || '', 'ronda']);
}
// Una lista de tarjetas: categorías, explicación y pista por tarjeta.
function tarjetas(fuente, mision, lista, opciones) {
  const valores = opciones.map(o => o.valor);
  lista.forEach((t, i) => {
    const id = fuente + '#' + (i + 1);
    if (!valores.includes(t.categoria)) hallazgo(fuente, id, 'categoría «' + t.categoria + '» sin botón de respuesta');
    if (!t.explicacion) hallazgo(fuente, id, 'sin explicación');
    if (!t.pista) hallazgo(fuente, id, 'sin pista');
    filas.push([fuente, mision, id, t.nombre, valores.join(' | '), t.categoria, t.explicacion || '', 'tarjeta']);
  });
  valores.forEach(v => { if (!lista.some(t => t.categoria === v)) hallazgo(fuente, fuente, 'ninguna tarjeta usa la categoría «' + v + '»'); });
}

for (const n of Object.keys(D)) {
  const v = D[n];
  if (Array.isArray(v) && v.length && v[0] && Array.isArray(v[0].opciones) && v[0].opciones[0] && typeof v[0].opciones[0] === 'object' && 'correcta' in v[0].opciones[0]) v.forEach((r, i) => ronda(n, mis(n), i, r.titulo, r.historia, r.opciones, r.explicacion));
}
// Rondas cuyas opciones llevan «correcta» solo en algunas (listaOpcionesSesgo) y rondas de «invento»: se tratan igual
if (Array.isArray(D.listaOpcionesSesgo)) ronda('listaOpcionesSesgo', '', 0, 'Sesgo', '', D.listaOpcionesSesgo);
const pares = [['listaTarjetasEntrenamiento', 'opcionesEntrenamiento', 1], ['listaTarjetasPrivacidadPrimaria', 'opcionesPrivacidadPrimaria', 4], ['listaMensajesSpam', 'opcionesSpam', 5], ['listaTarjetasPrivacidadSecundaria', 'opcionesPrivacidadSecundaria', ''],
  ['listaTarjetasVidaDiaria', 'opcionesVidaDiaria', 11], ['listaTarjetasAgentes', 'opcionesAgentes', 15], ['listaTarjetasMemoria', 'opcionesMemoria', 17], ['listaTarjetas4D', 'opciones4D', 18], ['listaTarjetasOrganizar', 'opcionesOrganizar', ''],
  ['listaTarjetasConexion', 'opcionesConexion', ''], ['listaTarjetasReglasDatos', 'opcionesReglasDatos', 5], ['listaTarjetasMision23', 'opcionesMision23', 23], ['listaTarjetasMision24', 'opcionesMision24', 24], ['listaTarjetasMision33', 'opcionesMision33', 33]];
pares.forEach(([a, b, m]) => { if (D[a] && D[b]) tarjetas(a, m, D[a], D[b]); else hallazgo(a, a, 'no se encontró la lista o sus opciones'); });
Object.entries(D.listaMiniPreguntas).forEach(([k, bloque]) => (bloque.preguntas || []).forEach((p, i) => ronda('listaMiniPreguntas.' + k, '', i, '', p.pregunta, p.opciones, p.explicacion)));
Object.entries(D.listaRetosAplicados || {}).forEach(([k, v]) => filas.push(['listaRetosAplicados.' + k, '', k, JSON.stringify(v).slice(0, 120), '', '', '', 'reto abierto']));
Object.keys(D).filter(k => k.startsWith('laboratorio')).forEach(k => { const l = D[k]; const ops = (l.variable && l.variable.opciones) || []; filas.push([k, mis(k), k, l.variable && l.variable.etiqueta, ops.map(o => o.texto).join(' | '), 'n/a (experimento)', l.conclusion && JSON.stringify(l.conclusion).slice(0, 200) || '', 'laboratorio']); if (!/simulaci/i.test(l.aviso || '')) hallazgo(k, k, 'el aviso no dice que es una simulación'); });

// Exámenes de bloque
Object.entries(E).forEach(([b, preguntas]) => preguntas.forEach((p, i) => {
  const id = 'examen-bloque-' + b + '#' + (i + 1), f = 'EXAMENES_DE_BLOQUE';
  // La clave no va en claro: solo su huella (ofuscación formativa, no secreto).
  if (!/^[0-9a-f]{16}$/.test(p.huella || '')) hallazgo(f, id, 'huella de respuesta correcta no válida');
  if ('correcta' in p) hallazgo(f, id, 'clave correcta en claro (debe ir solo la huella)');
  if (p.opciones.length !== 4) hallazgo(f, id, p.opciones.length + ' opciones (se esperaban 4)');
  if (dup(p.opciones)) hallazgo(f, id, 'opciones repetidas');
  if (!p.explicacion) hallazgo(f, id, 'sin explicación de la respuesta');
  filas.push([f, p.mision, id, p.enunciado, p.opciones.join(' | '), '(huella, sin clave en claro)', p.explicacion || '', 'test']);
}));
// Examen del alumnado (sin claves: son privadas)
X.forEach((p, i) => { const id = 'examen-alumnado#' + p.numero; if (p.tipo === 'test' && (!p.opciones || p.opciones.length < 2)) hallazgo('PREGUNTAS_DEL_EXAMEN', id, 'test sin opciones'); filas.push(['PREGUNTAS_DEL_EXAMEN', '', id, p.enunciado, (p.opciones || []).join(' | '), '(clave en docente/, privada)', '', p.tipo]); });

const csvc = celdaCsv;
const resumen = Object.entries(estad).map(([f, e]) => `| ${f} | ${e.n} | ${(100 * e.l / e.n).toFixed(0)} % |`).join('\n');
const md = ['# Inventario de actividades y respuestas (tarea 08)', '',
  'Generado por `node herramientas/inventario_actividades.js`. Detecta problemas **estructurales**; la justificación pedagógica de cada respuesta y la regresión funcional las valida una persona (docente de 1.º ESO + QA).', '',
  `- Elementos inventariados: **${filas.length}** (ver \`docs/inventario_actividades.csv\`)`, `- Hallazgos automáticos: **${hallazgos.length}**`,
  '- **No cubierto:** ramas del chat de reglas (`js_byte_cerebro.js`, `js_frases.js`) y claves del examen del alumnado (privadas, en `docente/`).', '',
  '## Respuesta correcta más larga (sesgo de longitud)', '', '| Fuente | Preguntas | Correcta = la más larga |', '|---|---|---|', resumen, '',
  '## Hallazgos', '', hallazgos.length ? '| Fuente | Elemento | Hallazgo |\n|---|---|---|\n' + hallazgos.map(h => `| ${h.fuente} | ${h.id} | ${h.msg} |`).join('\n') : 'Ninguno.', ''].join('\n');
console.log('Elementos: %d · hallazgos: %d', filas.length, hallazgos.length);
hallazgos.slice(0, 15).forEach(h => console.log(' -', h.fuente, h.id, h.msg));
if (process.argv.includes('--comprobar')) process.exit(hallazgos.length ? 1 : 0);
fs.writeFileSync(path.join(RAIZ, 'docs', 'INVENTARIO_ACTIVIDADES.md'), md);
fs.writeFileSync(path.join(RAIZ, 'docs', 'inventario_actividades.csv'), ['fuente,mision,id,enunciado,opciones,correcta,justificacion,tipo'].concat(filas.map(f => f.map(csvc).join(','))).join('\n') + '\n');
