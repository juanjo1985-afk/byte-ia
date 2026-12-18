#!/usr/bin/env node
// Prepara artifacts/dist-qa: copia de dist-publico con el catalán reactivado
// SOLO en la copia de pruebas (el producto lo lleva desactivado hasta su
// revisión, caso 1). Las páginas del repo no se tocan.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const RAIZ = path.join(__dirname, '../../..');
execSync('python3 herramientas/construir_dist.py', { cwd: RAIZ, stdio: 'inherit' });
const destino = path.join(__dirname, '../artifacts/dist-qa');
fs.rmSync(destino, { recursive: true, force: true });
fs.cpSync(path.join(RAIZ, 'dist-publico'), destino, { recursive: true });
// El diccionario no se publica con CA desactivado; entra solo en esta
// copia de QA para seguir probando el catalán en los 6 viewports.
fs.copyFileSync(path.join(RAIZ, 'traducciones-ca.js'),
  path.join(destino, 'traducciones-ca.js'));
for (const archivo of fs.readdirSync(destino).filter((f) => f.endsWith('.html'))) {
  const ruta = path.join(destino, archivo);
  fs.writeFileSync(ruta, fs.readFileSync(ruta, 'utf8')
    .replaceAll('/*catalan-activo*/false', '/*catalan-activo*/true'));
}
console.log('dist-qa listo en', destino);
