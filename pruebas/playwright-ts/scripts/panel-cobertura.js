#!/usr/bin/env node
// Panel de cobertura (caso 20): resumen visible en artifacts/ a partir del
// manifiesto de capturas y, si existen, los resúmenes de cobertura JS/Python.
// Sin tocar workflows: se ejecuta con `npm run panel:cobertura` o al final
// de screenshots:audit. Escribe panel-cobertura.md y .html.
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const manifiesto = path.join(RAIZ, 'artifacts/screenshots-manifest.json');
let datos = [];
if (fs.existsSync(manifiesto)) datos = JSON.parse(fs.readFileSync(manifiesto, 'utf8'));
const capturas = datos.filter((d) => d.ruta);
const por = (clave) => {
  const cuenta = {};
  for (const d of capturas) cuenta[d[clave]] = (cuenta[d[clave]] || 0) + 1;
  return Object.entries(cuenta).sort().map(([k, v]) => `${k}: ${v}`).join(' · ') || 'sin datos';
};
const lineas = [
  '# Panel de cobertura Byte IA',
  '',
  `Generado: ${new Date().toISOString()}`,
  '',
  `- Registros en manifiesto: ${datos.length}`,
  `- Capturas con archivo: ${capturas.length}`,
  `- Por idioma: ${por('idioma')}`,
  `- Por viewport: ${por('viewport')}`,
  `- Desbordes horizontales: ${capturas.filter((d) => d.desborde).length}`,
  `- Imágenes rotas visibles: ${capturas.reduce((s, d) => s + (d.imagenesRotas || 0), 0)}`,
  `- Axe serias/críticas: ${datos.reduce((s, d) => s + (d.axeSerias || 0) + (d.axeCriticas || 0), 0)}`,
];
const resumenJs = path.join(RAIZ, '../unitarias/js/coverage/coverage-summary.json');
if (fs.existsSync(resumenJs)) {
  const total = JSON.parse(fs.readFileSync(resumenJs, 'utf8')).total;
  lineas.push(`- Cobertura JS (fuente/js): líneas ${total.lines.pct} % · ramas ${total.branches.pct} % · funciones ${total.functions.pct} %`);
}
fs.mkdirSync(path.join(RAIZ, 'artifacts'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'artifacts/panel-cobertura.md'), lineas.join('\n') + '\n');
fs.writeFileSync(path.join(RAIZ, 'artifacts/panel-cobertura.html'),
  '<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>Panel de cobertura Byte IA</title>'
  + '<pre>' + lineas.join('\n').replace(/</g, '&lt;') + '</pre></html>\n');
console.log(lineas.join('\n'));
