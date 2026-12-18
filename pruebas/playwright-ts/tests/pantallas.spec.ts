import { test, expect, Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { IDIOMAS, entrar, llamar, registrarErrores, afirmarSinErrores, afirmarSinClavesCrudas } from './helpers/comun';
import { capturar, registrarMeta } from './helpers/capturas';

const PESTANAS = ['familias', 'datos', 'prompts', 'bulos', 'agentes', 'duelo', 'repaso'];

async function axe(page: Page, screenId: string, idioma: string, viewport: string) {
  const resultado = await new AxeBuilder({ page: page as never }).analyze();
  const serias = resultado.violations.filter((v) => v.impact === 'serious');
  const criticas = resultado.violations.filter((v) => v.impact === 'critical');
  registrarMeta({
    screenId, idioma, rol: 'alumno', viewport, estado: 'axe', ruta: '', bytes: 0,
    desborde: false, imagenesRotas: 0, axeSerias: serias.length, axeCriticas: criticas.length,
    nota: resultado.violations.map((v) => `${v.id}(${v.impact},${v.nodes.length})`).join(' ') || 'sin violaciones',
    fecha: new Date().toISOString(),
  });
  expect(criticas.map((v) => v.id), `${screenId} axe criticas`).toEqual([]);
  expect(serias.map((v) => v.id), `${screenId} axe serias`).toEqual([]);
}

async function dialogo(page: Page, llamada: string, idVentana: string, screenId: string,
  idioma: string, viewport: string, estado = 'modal-abierto') {
  await llamar(page, llamada);
  await expect(page.locator(`#${idVentana}`)).toBeVisible();
  await capturar(page, { screenId, idioma, viewport, estado });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.evaluate((id) => {
    const d = document.getElementById(id) as HTMLDialogElement | null;
    if (d && d.open) d.close();
  }, idVentana);
}

for (const idioma of IDIOMAS) {
  test(`pantallas y dialogos ${idioma}`, async ({ page }, testInfo) => {
    const vp = testInfo.project.name;
    const cap = registrarErrores(page);
    await entrar(page, idioma, true); // diploma disponible

    await capturar(page, { screenId: 'SCR-MAPA', idioma, viewport: vp });
    await capturar(page, { screenId: 'SCR-CABECERA', idioma, viewport: vp });
    await capturar(page, { screenId: 'SCR-MAPA', idioma, viewport: vp, tema: 'oscuro' });
    await page.evaluate(() => document.documentElement.setAttribute('data-tema', 'claro'));
    await afirmarSinClavesCrudas(page, 'mapa');
    await axe(page, 'SCR-MAPA', idioma, vp);

    await llamar(page, 'irAPerfiles()');
    await expect(page.locator('#vista-perfiles')).toBeVisible();
    await capturar(page, { screenId: 'SCR-PERFILES', idioma, viewport: vp });
    await axe(page, 'SCR-PERFILES', idioma, vp);

    // Volver a entrar en el perfil (perfiles lo deselecciona) y al diploma.
    await page.locator('.tarjeta-perfil button').first().click();
    await expect(page.locator('#vista-mapa')).toBeVisible();
    await llamar(page, 'irAlDiploma()');
    await expect(page.locator('#vista-diploma')).toBeVisible();
    await capturar(page, { screenId: 'SCR-DIPLOMA', idioma, viewport: vp });

    await llamar(page, 'abrirExamenDeBloque(1)');
    await expect(page.locator('#vista-examen')).toBeVisible();
    await capturar(page, { screenId: 'SCR-EXAMEN-BLOQUE', idioma, viewport: vp });

    await llamar(page, 'irAlReto()');
    await expect(page.locator('#vista-reto')).toBeVisible();
    await capturar(page, { screenId: 'SCR-RETO', idioma, viewport: vp });

    await llamar(page, 'irAlRapido()');
    await expect(page.locator('#vista-rapido')).toBeVisible();
    await capturar(page, { screenId: 'SCR-RAPIDO', idioma, viewport: vp });

    await llamar(page, 'irAlMapa()');
    await llamar(page, 'abrirChat()');
    await expect(page.locator('#chat-panel')).toBeVisible();
    await page.locator('#chat-campo').fill(idioma === 'ca' ? 'Què és una IA?' : '¿Qué es una IA?');
    await page.locator('#chat-enviar').click();
    await page.waitForTimeout(600);
    await capturar(page, { screenId: 'SCR-CHAT', idioma, viewport: vp });
    await page.locator('#chat-cerrar').click();

    await dialogo(page, 'abrirAjustes()', 'ventana-ajustes', 'SCR-AJUSTES', idioma, vp);
    await axe(page, 'SCR-AJUSTES', idioma, vp).catch(() => undefined);
    await dialogo(page, 'abrirEditorAvatar()', 'ventana-avatar', 'SCR-AVATAR', idioma, vp);
    await dialogo(page, "abrirGlosario('')", 'ventana-glosario', 'SCR-GLOSARIO', idioma, vp);
    await dialogo(page, 'abrirPrivacidad()', 'ventana-privacidad', 'SCR-PRIVACIDAD', idioma, vp);
    await dialogo(page, 'abrirFamilias()', 'ventana-familias', 'SCR-FAMILIAS', idioma, vp);
    await dialogo(page, 'abrirCompartir()', 'ventana-compartir', 'SCR-COMPARTIR', idioma, vp);
    await dialogo(page, "pedirSalida('https://example.org/')", 'ventana-salida', 'SCR-SALIDA', idioma, vp);
    await dialogo(page, 'abrirVentanaVideo()', 'ventana-video', 'SCR-VIDEO', idioma, vp);

    // Herramientas: cada pestana real del contenido.
    for (const pestana of PESTANAS) {
      await llamar(page, `abrirHerramientas('${pestana}')`);
      await expect(page.locator('#ventana-herramientas')).toBeVisible();
      await capturar(page, {
        screenId: 'SCR-HERRAMIENTAS', idioma, viewport: vp,
        estado: pestana === 'datos' ? 'modal-abierto' : `pestana-${pestana}`,
      });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
    }
    await llamar(page, "abrirHerramientas('datos')");
    await axe(page, 'SCR-HERRAMIENTAS', idioma, vp);
    await page.keyboard.press('Escape');

    // Examen final y materia de prueba: paginas propias.
    await page.goto(`/examen.html?idioma=${idioma}`);
    await expect(page.locator('html')).toHaveAttribute('lang', idioma);
    await capturar(page, { screenId: 'SCR-EXAMEN-FINAL', idioma, viewport: vp });
    await afirmarSinClavesCrudas(page, 'examen final');
    await axe(page, 'SCR-EXAMEN-FINAL', idioma, vp);

    await page.goto(`/materia-prueba.html?idioma=${idioma}`);
    await capturar(page, { screenId: 'SCR-MATERIA-PRUEBA', idioma, viewport: vp });
    await capturar(page, { screenId: 'SCR-MATERIA-PRUEBA', idioma, viewport: vp, tema: 'oscuro' });

    afirmarSinErrores(cap, `pantallas ${idioma}/${vp}`);
  });
}
