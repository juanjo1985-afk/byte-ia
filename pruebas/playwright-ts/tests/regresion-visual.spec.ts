import { test, expect } from '@playwright/test';
import { entrar, llamar } from './helpers/comun';

// Caso 18: regresión visual en subconjunto estable (perfiles, mapa, misión 1)
// en un solo viewport. Las referencias viven junto a esta prueba; se
// regeneran a propósito con --update-snapshots tras un cambio visual querido.
test('regresión visual: perfiles, mapa y misión 1', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-laptop', 'subconjunto estable: un viewport');
  await page.goto('/index.html?idioma=es');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload();
  await page.waitForSelector('#vista-perfiles:not([hidden])');
  await expect(page).toHaveScreenshot('perfiles.png', { animations: 'disabled', mask: [page.locator('#asistente')], maxDiffPixelRatio: 0.01 });

  await entrar(page, 'es');
  await expect(page).toHaveScreenshot('mapa.png', { animations: 'disabled', mask: [page.locator('#asistente')], maxDiffPixelRatio: 0.01 });

  await llamar(page, 'irAMision(1)');
  await expect(page.locator('#vista-mision-1')).toBeVisible();
  await expect(page).toHaveScreenshot('mision-1.png', { animations: 'disabled', mask: [page.locator('#asistente')], maxDiffPixelRatio: 0.01 });
});
