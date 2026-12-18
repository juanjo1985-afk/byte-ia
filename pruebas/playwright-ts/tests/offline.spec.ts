import { test, expect } from '@playwright/test';
import { entrar, llamar, registrarErrores } from './helpers/comun';
import { capturar } from './helpers/capturas';

// Caso 16: recorrido completo sin conexión (mapa -> misión -> chat ->
// herramienta). La app es de un solo HTML: tras cargar, no necesita red.
test('sin conexión: mapa, misión, chat y herramienta', async ({ page, context }, testInfo) => {
  const vp = testInfo.project.name;
  const cap = registrarErrores(page);
  await entrar(page, 'es');
  await context.setOffline(true);
  try {
    await llamar(page, 'irAMision(1)');
    await expect(page.locator('#vista-mision-1')).toBeVisible();
    await capturar(page, { screenId: 'SCR-MISION-01', idioma: 'es', rol: 'offline', viewport: vp, estado: 'offline' });

    await llamar(page, 'abrirChat()');
    await expect(page.locator('#chat-panel')).toBeVisible();
    await page.locator('#chat-campo').fill('¿Qué es una IA?');
    await expect(page.locator('#chat-contador')).toHaveText('15/120');
    await page.locator('#chat-enviar').click();
    await page.waitForTimeout(700);
    await expect(page.locator('#chat-mensajes')).not.toBeEmpty();
    await page.locator('#chat-cerrar').click();

    await llamar(page, "abrirHerramientas('datos')");
    await expect(page.locator('#ventana-herramientas')).toBeVisible();
    await capturar(page, { screenId: 'SCR-HERRAMIENTAS', idioma: 'es', rol: 'offline', viewport: vp, estado: 'offline' });
    await page.keyboard.press('Escape');
  } finally {
    await context.setOffline(false);
  }
  expect(cap.erroresPagina, 'offline pageerror').toEqual([]);
  expect(cap.consola, 'offline consola').toEqual([]);
});
