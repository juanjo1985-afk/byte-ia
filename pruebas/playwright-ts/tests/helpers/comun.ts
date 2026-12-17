import { Page, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

export const RAIZ = path.resolve(__dirname, '../../../..');
export const CLAVE = 'chispa-ia-perfiles-v3';
export const IDIOMAS = (process.env.QA_IDIOMAS || 'es,ca').split(',') as Array<'es' | 'ca'>;
export const MISIONES = process.env.QA_MISIONES
  ? process.env.QA_MISIONES.split(',').map(Number)
  : Array.from({ length: 42 }, (_, i) => i + 1);

// Estado real de la web (version 4, ver pruebas/comun_navegador.py).
export function estadoCompleto(total = 42, completado = false) {
  return {
    version: 4,
    ajustes: { desbloquearTodo: true },
    perfiles: [{
      id: 'p1', nombre: 'Lucía', avatar: 'capucha.visor.lima.ninguno', nivelAvatarVisto: 1,
      estrellasPorMision: Array(total).fill(completado ? 3 : 0), completadas: Array(total).fill(completado),
    }],
  };
}

export type CapturaErrores = {
  erroresPagina: string[]; consola: string[]; redMala: string[]; redConocida: string[];
};

// 404 conocido y documentado: imagenes opcionales del docente imagenes/*.png
// (la web pinta la ilustracion SVG de respaldo; se verifica en capturas).
const RED_CONOCIDA = /\/imagenes\/[\w.-]+\.png$/;

export function registrarErrores(page: Page): CapturaErrores {
  const cap: CapturaErrores = { erroresPagina: [], consola: [], redMala: [], redConocida: [] };
  page.on('pageerror', (e) => cap.erroresPagina.push(String(e).slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const url = (m.location() || {}).url || '';
    if (RED_CONOCIDA.test(url)) return;
    cap.consola.push(m.text().slice(0, 200));
  });
  page.on('response', (r) => {
    if (r.status() >= 400) {
      (RED_CONOCIDA.test(r.url()) ? cap.redConocida : cap.redMala).push(`${r.status()} ${r.url()}`);
    }
    if (!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(r.url())) cap.redMala.push(`externa ${r.url()}`);
  });
  page.on('requestfailed', (r) => {
    if (!RED_CONOCIDA.test(r.url())) cap.redMala.push(`fallo ${r.url()} ${r.failure()?.errorText || ''}`);
  });
  return cap;
}

export function afirmarSinErrores(cap: CapturaErrores, contexto: string) {
  expect(cap.erroresPagina, `${contexto} pageerror`).toEqual([]);
  expect(cap.consola, `${contexto} console.error`).toEqual([]);
  expect(cap.redMala, `${contexto} red`).toEqual([]);
}

// Abre la app en el idioma, siembra el perfil desbloqueado y entra al mapa
// pulsando el boton real de la tarjeta de perfil.
export async function entrar(page: Page, idioma: 'es' | 'ca', completado = false) {
  await page.goto(`/index.html?idioma=${idioma}`);
  await page.evaluate(([clave, estado]) => {
    localStorage.setItem(clave as string, JSON.stringify(estado));
  }, [CLAVE, estadoCompleto(42, completado)] as unknown as [string, unknown]);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', idioma);
  await page.waitForSelector('.tarjeta-perfil button, #vista-mapa:not([hidden])', { timeout: 15000 });
  const tarjeta = page.locator('.tarjeta-perfil button').first();
  if (await tarjeta.isVisible().catch(() => false)) await tarjeta.click();
  await expect(page.locator('#vista-mapa')).toBeVisible();
  // estadoJuego/almacen son globales lexicos (let), no propiedades de window:
  // se accede con evaluate de cadena, como en pruebas/comun_navegador.py.
  await page.evaluate('() => { almacen.ajustes.desbloquearTodo = true; irAlMapa(); }');
}

export async function llamar(page: Page, expresion: string) {
  await page.evaluate((e) => { (0, eval)(e); }, expresion);
  await page.waitForTimeout(120);
}

export async function afirmarSinClavesCrudas(page: Page, contexto: string) {
  const texto = await page.locator('body').innerText();
  for (const prohibido of ['undefined', 'NaN', '{{', '}}', '[object Object]']) {
    expect(texto, `${contexto}: clave cruda ${prohibido}`).not.toContain(prohibido);
  }
}

// Respuestas correctas/incorrectas desde el JSON de contenido (es y ca),
// igual que el jugador automatico de pruebas/comun_navegador.py: la web
// publica no marca las respuestas en el DOM.
export function respuestasDesdeJson() {
  const datos = JSON.parse(fs.readFileSync(path.join(RAIZ, 'contenido/es/datos.json'), 'utf8'));
  const ca = JSON.parse(fs.readFileSync(path.join(RAIZ, 'contenido/ca/traducciones.json'), 'utf8'));
  const correctas = new Set<string>(); const incorrectas = new Set<string>();
  const conError = new Set<string>(); const tarjetas: Record<string, string> = {};
  const anadir = (s: Set<string>, t?: string) => { if (t) { s.add(t); if (ca[t]) s.add(ca[t]); } };
  const recorrer = (nodo: unknown): void => {
    if (Array.isArray(nodo)) { nodo.forEach(recorrer); return; }
    if (!nodo || typeof nodo !== 'object') return;
    const o = nodo as Record<string, unknown>;
    if (o.correcta === true) anadir(correctas, o.texto as string);
    if (o.correcta === false) anadir(incorrectas, o.texto as string);
    if (o.error === true) anadir(conError, o.etiqueta as string);
    if (typeof o.nombre === 'string' && typeof o.categoria === 'string') {
      tarjetas[o.nombre] = o.categoria;
      if (ca[o.nombre]) tarjetas[ca[o.nombre]] = o.categoria;
    }
    Object.values(o).forEach(recorrer);
  };
  recorrer(datos);
  return { correctas: [...correctas], incorrectas: [...incorrectas], conError: [...conError], tarjetas };
}
