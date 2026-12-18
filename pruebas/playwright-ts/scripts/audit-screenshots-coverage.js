#!/usr/bin/env node
// Auditoria de cobertura de capturas: fusiona los manifiestos por proyecto y
// exige cada pantalla x idioma x viewport en su estado base, con archivo
// presente y no vacio. Escribe artifacts/screenshots-manifest.json y
// artifacts/matriz-resultados.csv. Sale con error si falta algo.
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const VIEWPORTS = ['desktop-fhd', 'desktop-laptop', 'tablet-ipad-pro', 'tablet-ipad-mini', 'mobile-iphone-15', 'mobile-pixel-7'];
const IDIOMAS = ['es', 'ca'];
const MISIONES = Array.from({ length: 42 }, (_, i) => `SCR-MISION-${String(i + 1).padStart(2, '0')}`);
const BASE = {
  'SCR-MAPA': 'default', 'SCR-PERFILES': 'default', 'SCR-DIPLOMA': 'default',
  'SCR-EXAMEN-BLOQUE': 'default', 'SCR-RETO': 'default', 'SCR-RAPIDO': 'default',
  'SCR-CHAT': 'default', 'SCR-EXAMEN-FINAL': 'default', 'SCR-MATERIA-PRUEBA': 'default',
  'SCR-AJUSTES': 'modal-abierto', 'SCR-AVATAR': 'modal-abierto', 'SCR-GLOSARIO': 'modal-abierto',
  'SCR-PRIVACIDAD': 'modal-abierto', 'SCR-FAMILIAS': 'modal-abierto', 'SCR-COMPARTIR': 'modal-abierto',
  'SCR-SALIDA': 'modal-abierto', 'SCR-VIDEO': 'modal-abierto', 'SCR-HERRAMIENTAS': 'modal-abierto',
  'SCR-CABECERA': 'default',
};
for (const m of MISIONES) BASE[m] = 'default';

let datos = [];
for (const vp of VIEWPORTS) {
  const archivos = fs.readdirSync(path.join(RAIZ, 'artifacts'))
    .filter((f) => f.startsWith(`screenshots-manifest-${vp}-`) && f.endsWith('.jsonl'));
  if (!archivos.length) { console.error(`Falta manifiesto de ${vp}`); process.exit(1); }
  for (const f of archivos) {
    for (const linea of fs.readFileSync(path.join(RAIZ, 'artifacts', f), 'utf8').split('\n')) {
      if (linea.trim()) datos.push(JSON.parse(linea));
    }
  }
}
// Deduplicar por combinacion quedandonos con el registro mas reciente.
const porClave = new Map();
for (const d of datos) porClave.set([d.viewport, d.idioma, d.screenId, d.estado, d.rol].join('|'), d);
datos = [...porClave.values()];
fs.writeFileSync(path.join(RAIZ, 'artifacts/screenshots-manifest.json'), JSON.stringify(datos, null, 1));

const csv = ['pantalla,idioma,viewport,rol,estado,bytes,desborde,imagenes_rotas,axe_serias,nota,ruta'];
for (const d of datos) {
  csv.push([d.screenId, d.idioma, d.viewport, d.rol, d.estado, d.bytes, d.desborde, d.imagenesRotas,
    d.axeSerias ?? '', `"${(d.nota || '').replace(/"/g, '""')}"`, d.ruta].join(','));
}
fs.writeFileSync(path.join(RAIZ, 'artifacts/matriz-resultados.csv'), csv.join('\n') + '\n');

const faltan = [];
let esperadas = 0;
for (const vp of VIEWPORTS) for (const idioma of IDIOMAS) for (const [pantalla, estado] of Object.entries(BASE)) {
  esperadas++;
  const d = datos.find((x) => x.viewport === vp && x.idioma === idioma && x.screenId === pantalla && x.estado === estado);
  if (!d || !d.ruta || !fs.existsSync(path.join(RAIZ, d.ruta)) || fs.statSync(path.join(RAIZ, d.ruta)).size < 1500) {
    faltan.push(`${vp}/${idioma}/${pantalla}__${estado}`);
  }
}
// Caso 17: pestañas de herramientas y tema oscuro (caso 19) obligatorios.
for (const vp of VIEWPORTS) for (const idioma of IDIOMAS) {
  for (const pestana of ['familias', 'prompts', 'bulos', 'agentes', 'duelo', 'repaso']) {
    esperadas++;
    const d = datos.find((x) => x.viewport === vp && x.idioma === idioma
      && x.screenId === 'SCR-HERRAMIENTAS' && x.estado === `pestana-${pestana}`);
    if (!d || !d.ruta || !fs.existsSync(path.join(RAIZ, d.ruta))) {
      faltan.push(`${vp}/${idioma}/SCR-HERRAMIENTAS__pestana-${pestana}`);
    }
  }
  for (const pantalla of ['SCR-MAPA', 'SCR-MATERIA-PRUEBA', ...MISIONES]) {
    esperadas++;
    const d = datos.find((x) => x.viewport === vp && x.idioma === idioma
      && x.screenId === pantalla && x.estado === 'oscuro');
    if (!d || !d.ruta || !fs.existsSync(path.join(RAIZ, d.ruta))) {
      faltan.push(`${vp}/${idioma}/${pantalla}__oscuro`);
    }
  }
}
// Feedback de misiones: acierto siempre; error capturado o registrado no-aplica.
for (const vp of VIEWPORTS) for (const idioma of IDIOMAS) for (const m of MISIONES) {
  esperadas += 2;
  for (const estado of ['feedback-acierto', 'feedback-error']) {
    const d = datos.find((x) => x.viewport === vp && x.idioma === idioma && x.screenId === m && x.estado === estado);
    if (!d || (estado === 'feedback-acierto' && (!d.ruta || !fs.existsSync(path.join(RAIZ, d.ruta))))) {
      faltan.push(`${vp}/${idioma}/${m}__${estado}`);
    }
  }
}
const capturas = datos.filter((d) => d.ruta);
const desbordes = capturas.filter((d) => d.desborde).length;
const rotas = capturas.reduce((s, d) => s + (d.imagenesRotas || 0), 0);
console.log(`Registros en manifiesto: ${datos.length}`);
console.log(`Capturas con archivo: ${capturas.length}`);
console.log(`Combinaciones base+feedback esperadas: ${esperadas}`);
console.log(`Desbordes horizontales: ${desbordes}; imagenes rotas visibles: ${rotas}`);
if (faltan.length) {
  console.error(`FALTAN ${faltan.length} combinaciones:`);
  faltan.slice(0, 40).forEach((f) => console.error(' -', f));
  process.exit(1);
}
console.log('Cobertura de capturas 100 % OK');
require('./panel-cobertura.js');
