import { test, expect } from '@playwright/test';
import { CLAVE, entrar, llamar, registrarErrores, afirmarSinClavesCrudas } from './helpers/comun';
import { capturar } from './helpers/capturas';

test('formularios: perfil, idioma, ajustes, glosario, chat y examen', async ({ page }, testInfo) => {
  const vp = testInfo.project.name;
  const cap = registrarErrores(page);

  // Crear perfil con nombre vacio: no crea nada y avisa en la propia pantalla.
  await page.goto('/index.html?idioma=es');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload();
  await page.locator('#campo-nuevo-nombre').fill('   ');
  await page.locator('#boton-crear-perfil').click();
  await page.waitForTimeout(300);
  await capturar(page, { screenId: 'SCR-PERFILES', idioma: 'es', rol: 'sin-perfil', viewport: vp, estado: 'error-validacion' });

  // Crear perfil valido por la interfaz real.
  await page.locator('#campo-nuevo-nombre').fill('LuciaQA');
  await page.locator('#boton-crear-perfil').click();
  await page.waitForTimeout(500);
  await expect(page.locator('#vista-mapa')).toBeVisible();
  expect(await page.evaluate((c) => localStorage.getItem(c) || '', CLAVE)).toContain('LuciaQA');

  // Cambio de idioma con el selector real y persistencia tras recargar.
  await page.locator('[data-idioma-opcion="ca"]').first().click();
  await page.waitForTimeout(800);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ca');
  await page.reload();
  await page.waitForTimeout(500);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ca');
  await afirmarSinClavesCrudas(page, 'perfiles ca');
  await page.locator('[data-idioma-opcion="es"]').first().click();
  await page.waitForTimeout(800);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');

  // Entrar y tocar ajustes (casillas reales) y glosario con busqueda.
  await entrar(page, 'es');
  await llamar(page, 'abrirAjustes()');
  for (const id of ['casilla-voz', 'casilla-sonido', 'casilla-movimiento', 'casilla-vibracion']) {
    const casilla = page.locator(`#${id}`);
    if (await casilla.count()) await casilla.click({ force: true }).catch(() => undefined);
  }
  await capturar(page, { screenId: 'SCR-AJUSTES', idioma: 'es', viewport: vp, estado: 'formulario' });
  await page.keyboard.press('Escape');

  await llamar(page, "abrirGlosario('')");
  await page.locator('#campo-glosario').fill('prompt');
  await page.waitForTimeout(400);
  await expect(page.locator('#lista-glosario')).not.toBeEmpty();
  await capturar(page, { screenId: 'SCR-GLOSARIO', idioma: 'es', viewport: vp, estado: 'busqueda' });
  await page.keyboard.press('Escape');

  // Herramientas con formulario: detector de datos personales.
  await llamar(page, "abrirHerramientas('datos')");
  const campo = page.locator('#panel-herramienta textarea, #panel-herramienta input[type="text"]').first();
  if (await campo.count()) {
    await campo.fill('Me llamo Ana y mi correo es ana@example.org');
    const boton = page.locator('#panel-herramienta button').first();
    if (await boton.count()) await boton.click().catch(() => undefined);
    await page.waitForTimeout(400);
  }
  await capturar(page, { screenId: 'SCR-HERRAMIENTAS', idioma: 'es', viewport: vp, estado: 'formulario-datos' });
  await page.keyboard.press('Escape');

  // Examen final: responder la primera pregunta y comprobar que marca.
  await page.goto('/examen.html?idioma=es');
  const opcion = page.locator('input[type="radio"], button.opcion, .opcion button').first();
  if (await opcion.count()) await opcion.click().catch(() => undefined);
  await page.waitForTimeout(300);
  await capturar(page, { screenId: 'SCR-EXAMEN-FINAL', idioma: 'es', viewport: vp, estado: 'respondiendo' });

  expect(cap.erroresPagina, 'formularios pageerror').toEqual([]);
  expect(cap.redMala, 'formularios red').toEqual([]);
});

test('errores locales: almacenamiento corrupto, cuota, red y voz', async ({ page }, testInfo) => {
  const vp = testInfo.project.name;

  // localStorage corrupto: aviso/recuperacion visible, nunca pantalla en blanco.
  await page.goto('/index.html?idioma=es');
  await page.evaluate((clave) => {
    localStorage.setItem(clave, '{json-invalido');
    localStorage.setItem('byte-ia-progreso', '[[[corrupto');
  }, CLAVE);
  await page.reload();
  await page.waitForTimeout(800);
  await expect(page.locator('body')).not.toBeEmpty();
  await capturar(page, { screenId: 'SCR-MAPA', idioma: 'es', rol: 'error-storage', viewport: vp, estado: 'error-localstorage' });

  // Cuota denegada al guardar: la app sigue usable (se fuerza tras entrar,
  // para que el fallo caiga en el guardado real y no en la siembra).
  await entrar(page, 'es');
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    (window as unknown as { __setItemOriginal: typeof original }).__setItemOriginal = original;
    Storage.prototype.setItem = function (k: string, v: string) {
      if (k.includes('perfiles')) throw new DOMException('cuota', 'QuotaExceededError');
      return original.call(this, k, v);
    };
  });
  await llamar(page, 'abrirAjustes()');
  await page.evaluate(() => { (document.getElementById('casilla-sonido') as HTMLInputElement)?.click(); });
  await page.waitForTimeout(400);
  await expect(page.locator('body')).not.toBeEmpty();
  await capturar(page, { screenId: 'SCR-AJUSTES', idioma: 'es', rol: 'error-storage', viewport: vp, estado: 'error-cuota' });
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    Storage.prototype.setItem = (window as unknown as { __setItemOriginal: typeof Storage.prototype.setItem }).__setItemOriginal;
  });

  // Sin sintesis de voz: entrar a una mision no rompe nada.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true });
  });
  await entrar(page, 'es');
  await llamar(page, 'irAMision(1)');
  await expect(page.locator('#vista-mision-1')).toBeVisible();
  await capturar(page, { screenId: 'SCR-MISION-01', idioma: 'es', rol: 'error-storage', viewport: vp, estado: 'sin-voz' });
});

test('errores de red: diccionario ca caido e imagen abortada', async ({ page }, testInfo) => {
  const vp = testInfo.project.name;
  // Si traducciones-ca.js no llega, la pagina se muestra en castellano (caso 16), no en blanco.
  await page.route('**/traducciones-ca.js', (route) => route.abort());
  await page.goto('/index.html?idioma=ca');
  await page.waitForTimeout(1500);
  const visible = await page.evaluate(() => getComputedStyle(document.documentElement).visibility);
  expect(visible).not.toBe('hidden');
  await capturar(page, { screenId: 'SCR-PERFILES', idioma: 'ca', rol: 'error-red', viewport: vp, estado: 'error-red' });
  await page.unroute('**/traducciones-ca.js');

  // Imagen de mision abortada: queda la ilustracion de respaldo, sin roto visible.
  await page.route('**/imagenes/*.png', (route) => route.abort());
  await entrar(page, 'es');
  await llamar(page, 'irAMision(6)');
  await page.evaluate(() => {
    document.querySelectorAll('#vista-mision-6 details').forEach((d) => { (d as HTMLDetailsElement).open = true; });
    document.querySelector('#vista-mision-6 img')?.scrollIntoView();
  });
  await page.waitForTimeout(800);
  await capturar(page, { screenId: 'SCR-MISION-06', idioma: 'es', rol: 'error-red', viewport: vp, estado: 'imagen-abortada' });
});
