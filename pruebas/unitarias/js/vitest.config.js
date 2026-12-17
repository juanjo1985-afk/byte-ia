// Configuracion de Vitest para el motor JS de Byte IA Academy.
//
// Por que Vitest (y no Jest): el repo no tiene bundler ni package.json en la
// raiz; el motor son scripts clasicos que herramientas/ensamblar.py concatena
// en un unico <script> por pagina, compartiendo ambito. Vitest (sobre Vite)
// permite un plugin minimo que, sin tocar ni una linea de fuente/js, anade a
// cada archivo un pie expositor: sus nombres de nivel superior quedan en
// globalThis con getter/setter sobre el enlace real. Asi, cuando un archivo
// usa un nombre de otro (listaMisiones, estadoJuego, frase...), lo resuelve
// igual que en la pagina concatenada, y los tests pueden leer/escribir ese
// estado y sustituir funciones. La cobertura v8 se atribuye a cada archivo
// original (el pie va sin mapear en el mapa de fuentes). Jest necesitaria un
// transformador a medida equivalente y su jsdom va por separado; con Node 24
// Vitest es la opcion mas ligera. Todo vive en pruebas/unitarias/js/: ni la
// raiz ni dist llevan package.json ni node_modules (prueba_publicacion.py).
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, '..', '..', '..');

// --- Mapa de fuentes VLQ minimo -------------------------------------------
// Lineas originales mapeadas a si mismas; el pie expositor queda sin mapear
// para que no cuente en la cobertura de fuente/js.
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function vlq(valor) {
  let v = valor < 0 ? ((-valor) << 1) + 1 : valor << 1;
  let salida = '';
  do {
    let digito = v & 31;
    v >>>= 5;
    if (v > 0) { digito |= 32; }
    salida += BASE64[digito];
  } while (v > 0);
  return salida;
}

function pluginScriptsClasicos() {
  return {
    name: 'byte-ia-scripts-clasicos',
    enforce: 'pre',
    transform(code, id) {
      const ruta = id.split('?')[0];
      if (!ruta.includes('/fuente/js/') || !ruta.endsWith('.js')) { return null; }
      const nombres = new Set();
      code.split('\n').forEach((linea) => {
        // Nivel superior en estos scripts: sangria 0 (examen) o 4 (indice).
        const m = /^(?: {4})?(?:function|const|let|var)\s+([A-Za-z_$][\w$]*)/.exec(linea);
        if (m) { nombres.add(m[1]); }
      });
      const pie = ['const __byteExportados = {};'];
      [...nombres].sort().forEach((nombre) => {
        pie.push(
          `try { Object.defineProperty(__byteExportados, ${JSON.stringify(nombre)}, ` +
          `{ enumerable: true, configurable: true, get: () => ${nombre}, set: (v) => { ${nombre} = v; } }); ` +
          `Object.defineProperty(globalThis, ${JSON.stringify(nombre)}, ` +
          `{ enumerable: true, configurable: true, get: () => ${nombre}, set: (v) => { ${nombre} = v; } }); } catch (e) {}`
        );
      });
      pie.push('export default __byteExportados;');
      const totalOriginales = code.split('\n').length;
      let lineaAnterior = 0;
      const mappings = [];
      for (let i = 0; i < totalOriginales; i++) {
        mappings.push(vlq(0) + vlq(0) + vlq(i - lineaAnterior) + vlq(0));
        lineaAnterior = i;
      }
      pie.forEach(() => mappings.push(''));
      return {
        code: code + '\n' + pie.join('\n'),
        map: {
          version: 3,
          file: ruta.split('/').pop(),
          sources: [ruta],
          sourcesContent: [code],
          names: [],
          mappings: mappings.join(';')
        }
      };
    }
  };
}

export default defineConfig({
  plugins: [pluginScriptsClasicos()],
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: { url: 'http://localhost/', pretendToBeVisual: true }
    },
    include: ['tests/**/*.test.js'],
    // Cada archivo de test arranca con un jsdom y unos modulos nuevos:
    // los scripts clasicos guardan estado en el ambito compartido y en
    // listeners del documento, como en una carga de pagina real.
    isolate: true,
    // La pagina indice es grande y, con cobertura, cargar todos los scripts
    // puede superar el timeout de hook por defecto en maquinas lentas.
    hookTimeout: 60000,
    testTimeout: 20000,
    coverage: {
      provider: 'v8',
      // Denominador: TODO el JavaScript del motor, sin exclusiones.
      // all:true hace que un archivo no cargado cuente como 0 %.
      all: true,
      allowExternal: true,
      include: [join(RAIZ, 'fuente', 'js', '*.js'),
        join(RAIZ, 'herramientas', 'inventario_logica.js')],
      // Excluidos a propósito (QA-07): plantillas HTML/CSS, el arnés de
      // pruebas (ayuda/, tests/) y el script inventario_actividades.js
      // (su lógica pura sí entra, en inventario_logica.js).
      reporter: ['text', 'json-summary', 'json'],
      reportsDirectory: './coverage',
      // Medido el 2026-12-16: 100 % en las cuatro metricas sobre los 32
      // archivos, ramas incluidas (tests/ramas-*.test.js cubren los
      // respaldos typeof, navegadores sin una API y estados limite; los
      // defensivos inalcanzables por construccion se simplificaron).
      thresholds: {
        lines: 100,
        functions: 100,
        statements: 100,
        branches: 100
      }
    }
  }
});
