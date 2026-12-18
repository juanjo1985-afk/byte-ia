import { Page, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

export type MetaCaptura = {
  screenId: string; idioma: string; rol: string; viewport: string; estado: string;
  ruta: string; bytes: number; desborde: boolean; imagenesRotas: number;
  axeSerias?: number; axeCriticas?: number; nota?: string; fecha: string;
};

// Manifiesto por proyecto (sin carreras entre workers); la auditoria los fusiona.
// Una linea JSON por registro y archivo por proceso: sin carreras entre
// las suites que corren en paralelo sobre el mismo viewport.
export function registrarMeta(meta: MetaCaptura) {
  const ruta = path.join(process.cwd(), 'artifacts',
    `screenshots-manifest-${meta.viewport}-${process.pid}.jsonl`);
  fs.mkdirSync(path.dirname(ruta), { recursive: true });
  fs.appendFileSync(ruta, JSON.stringify(meta) + '\n');
}

export async function capturar(page: Page, opts: {
  screenId: string; idioma: string; rol?: string; viewport: string; estado?: string; nota?: string;
  tema?: 'claro' | 'oscuro';
}): Promise<MetaCaptura> {
  // Caso 19: tema oscuro en todas las capturas (estado «oscuro» o prefijo).
  if (opts.tema) {
    await page.evaluate((tema) => document.documentElement.setAttribute('data-tema', tema), opts.tema);
    await page.waitForTimeout(60);
  }
  const estado = opts.estado || (opts.tema === 'oscuro' ? 'oscuro' : 'default');
  const rol = opts.rol || 'alumno';
  const dir = path.join(process.cwd(), 'artifacts/screenshots', opts.viewport, opts.idioma, rol);
  fs.mkdirSync(dir, { recursive: true });
  const archivo = path.join(dir, `${opts.screenId}__${estado}.jpg`);
  await page.evaluate(() => document.fonts.ready.then(() => undefined)).catch(() => undefined);
  // Imagenes perezosas: recorrer la pagina para disparar su carga y esperar
  // a que completen o caigan a la ilustracion de respaldo, sin ocultar rotos.
  const pendientes = await page.evaluate(() => {
    document.querySelectorAll('details').forEach((d) => {
      if (d.getClientRects().length && !d.closest('[hidden]')) d.open = true;
    });
    return [...document.images].filter((img) => img.getClientRects().length
      && !img.closest('[hidden]') && !img.complete).length;
  }).catch(() => 0);
  if (pendientes > 0) {
    await page.evaluate(async () => {
      const paso = Math.max(600, window.innerHeight * 2);
      for (let y = 0; y < document.documentElement.scrollHeight; y += paso) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 40));
      }
      window.scrollTo(0, 0);
    }).catch(() => undefined);
  }
  await page.waitForFunction(() => [...document.images]
    .filter((img) => img.getClientRects().length && !img.closest('[hidden]'))
    .every((img) => img.src.startsWith('data:image/svg') || img.complete),
  undefined, { timeout: 8000 }).catch(() => undefined);
  await page.waitForTimeout(20);
  const desborde = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 2);
  const imagenesRotas = await page.evaluate(() => [...document.images]
    .filter((img) => img.getClientRects().length && !img.closest('[hidden]')
      && !(img.src.startsWith('data:image/svg') || (img.complete && img.naturalWidth > 0))).length);
  // Captura de ventana (como la matriz 336): la de pagina completa de cada
  // mision en 6 viewports disparaba el tiempo en este entorno; queda como
  // limite registrado en el README. El desborde y las imagenes se comprueban
  // sobre el DOM completo, no solo lo visible.
  await page.screenshot({ path: archivo, fullPage: false, type: 'jpeg', quality: 40, scale: 'css', animations: 'disabled' });
  const bytes = fs.statSync(archivo).size;
  const meta: MetaCaptura = {
    screenId: opts.screenId, idioma: opts.idioma, rol, viewport: opts.viewport, estado,
    ruta: path.relative(process.cwd(), archivo), bytes, desborde, imagenesRotas,
    nota: opts.nota, fecha: new Date().toISOString(),
  };
  registrarMeta(meta);
  expect(bytes, `${opts.screenId} captura en blanco`).toBeGreaterThan(1500);
  expect(desborde, `${opts.screenId} (${opts.idioma}/${opts.viewport}) desborde horizontal`).toBe(false);
  expect(imagenesRotas, `${opts.screenId} imagenes rotas visibles`).toBe(0);
  return meta;
}
