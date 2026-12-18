import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { IDIOMAS, MISIONES, entrar, llamar, registrarErrores, afirmarSinErrores, respuestasDesdeJson } from './helpers/comun';
import { capturar, registrarMeta } from './helpers/capturas';

const R = respuestasDesdeJson();

// Pulsa un boton visible de la mision cuyo texto contenga alguna respuesta de
// la lista (correcta o incorrecta segun el JSON). Devuelve si lo hubo.
const JS_PULSAR = `([n, lista]) => {
  const v = document.querySelector('#vista-mision-' + n);
  const norm = s => (s || '').replace(/\\s+/g, ' ').trim();
  const b = [...v.querySelectorAll('button')].find(e => e.getClientRects().length && !e.disabled
    && !e.closest('[hidden]') && lista.some(t => norm(e.textContent).includes(norm(t))));
  if (!b) return false;
  b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return true;
}`;

// Un paso de acierto generico (tarjetas, caza, laboratorio, taller, avanzar),
// portado del jugador automatico de pruebas/comun_navegador.py.
const JS_PASO = `([n, R]) => {
  const v = document.querySelector('#vista-mision-' + n);
  const vis = e => e.getClientRects().length > 0 && !e.disabled && !e.closest('[hidden]');
  const pulsar = e => e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  const norm = s => (s || '').replace(/\\s+/g, ' ').trim();
  const nombreTarjeta = v.querySelector('.nombre-tarjeta');
  if (nombreTarjeta && R.tarjetas[norm(nombreTarjeta.textContent)]) {
    const b = [...v.querySelectorAll('[data-valor]')]
      .find(e => vis(e) && e.getAttribute('data-valor') === R.tarjetas[norm(nombreTarjeta.textContent)]);
    if (b) { pulsar(b); return 'tarjeta'; }
  }
  let b = [...v.querySelectorAll('button')].find(e => vis(e)
    && R.correctas.some(t => norm(e.textContent).includes(norm(t))));
  if (b) { pulsar(b); return 'correcta'; }
  b = [...v.querySelectorAll('.zona-caza')].find(e => vis(e) && e.getAttribute('aria-pressed') !== 'true'
    && R.conError.includes(e.getAttribute('aria-label')));
  if (b) { pulsar(b); return 'error-cazado'; }
  b = [...v.querySelectorAll('[data-lab-terminar]')].find(vis); if (b) { pulsar(b); return 'lab-terminar'; }
  b = [...v.querySelectorAll('[data-lab-conclusion]')].find(vis); if (b) { pulsar(b); return 'lab-conclusion'; }
  window.__probadas = window.__probadas || {};
  const hechas = (window.__probadas[n] = window.__probadas[n] || []);
  b = [...v.querySelectorAll('[data-lab-probar]')].find(vis);
  if (b) { const e = v.querySelector('[data-lab-opcion][aria-pressed="true"]');
    if (e) hechas.push(e.getAttribute('data-lab-opcion')); pulsar(b); return 'lab-probar'; }
  b = [...v.querySelectorAll('[data-lab-opcion]')].find(e => vis(e)
    && e.getAttribute('aria-pressed') !== 'true' && !hechas.includes(e.getAttribute('data-lab-opcion')));
  if (b) { pulsar(b); return 'lab-opcion'; }
  const hechos9 = (window.__probadas['c' + n] = window.__probadas['c' + n] || []);
  b = [...v.querySelectorAll('#zona-conjuntos button')].find(e => vis(e) && !hechos9.includes(e.textContent));
  if (b) { hechos9.push(b.textContent); pulsar(b); return 'conjunto'; }
  const grupos = [...v.querySelectorAll('.grupo-seleccion')];
  if (grupos.length) {
    const sin = grupos.find(g => !g.querySelector('.ficha[aria-pressed="true"]'));
    if (sin) { pulsar(sin.querySelector('.ficha')); return 'taller-ficha'; }
    b = [...v.querySelectorAll('button')].find(e => vis(e) && /Crear resultado|Crear resultat/.test(e.textContent));
    if (b) { pulsar(b); return 'taller-crear'; }
  }
  b = [...v.querySelectorAll('button')].find(e => vis(e)
    && /^(Siguiente|Següent|Continuar|Terminar|Acabar|Seguir|Ver resultado|Veure resultat|Otra ronda|Una altra ronda)/i
      .test(e.textContent.trim().replace(/^[^\\wÁ-ú]+/, '')));
  if (b) { pulsar(b); return 'avanza'; }
  return null;
}`;

for (const idioma of IDIOMAS) {
  test(`42 misiones ${idioma} con feedback`, async ({ page }, testInfo) => {
    const vp = testInfo.project.name;
    const cap = registrarErrores(page);
    await entrar(page, idioma);
    await page.evaluate((r) => { (window as unknown as { __qaR: unknown }).__qaR = r; }, R);
    for (const n of MISIONES) {
      const screenId = `SCR-MISION-${String(n).padStart(2, '0')}`;
      await llamar(page, `irAMision(${n})`);
      await expect(page.locator(`#vista-mision-${n}`)).toBeVisible();
      const titulo = (await page.locator(`#titulo-mision-${n}`).innerText()).trim();
      expect(titulo.startsWith(idioma === 'ca' ? `Missió ${n}:` : `Misión ${n}:`),
        `${screenId} titulo ${idioma}: ${titulo}`).toBe(true);
      await capturar(page, { screenId, idioma, viewport: vp });
      await capturar(page, { screenId, idioma, viewport: vp, tema: 'oscuro' });
      await page.evaluate(() => document.documentElement.setAttribute('data-tema', 'claro'));

      if ([1, 5, 42].includes(n)) {
        const resultado = await new AxeBuilder({ page: page as never }).include(`#vista-mision-${n}`).analyze();
        const serias = resultado.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        registrarMeta({
          screenId, idioma, rol: 'alumno', viewport: vp, estado: 'axe', ruta: '', bytes: 0,
          desborde: false, imagenesRotas: 0, axeSerias: serias.length, axeCriticas: 0,
          nota: resultado.violations.map((v) => `${v.id}(${v.impact},${v.nodes.length})`).join(' ') || 'sin violaciones',
          fecha: new Date().toISOString(),
        });
        expect(serias.map((v) => v.id), `${screenId} axe serias/criticas`).toEqual([]);
      }

      // Feedback de error si la actividad tiene respuesta incorrecta pulsable.
      const huboError = await page.evaluate(`(${JS_PULSAR})([${n}, window.__qaR.incorrectas])`);
      if (huboError) {
        await page.waitForTimeout(200);
        const feedback = await page.evaluate((v) => [...document.querySelectorAll(
          `${v} .retroalimentacion, ${v} [aria-live]`)]
          .some((e) => (e.textContent || '').trim().length > 3), `#vista-mision-${n}`);
        expect(feedback, `${screenId} feedback de error visible`).toBe(true);
        await capturar(page, { screenId, idioma, viewport: vp, estado: 'feedback-error' });
      } else {
        registrarMeta({
          screenId, idioma, rol: 'alumno', viewport: vp, estado: 'feedback-error', ruta: '', bytes: 0,
          desborde: false, imagenesRotas: 0, nota: 'no aplica: actividad sin respuesta incorrecta pulsable',
          fecha: new Date().toISOString(),
        });
      }

      // Aciertos hasta completar (o hasta agotar pasos): captura del estado final.
      let completada = false; const pasosLog: string[] = [];
      for (let paso = 0; paso < 90; paso++) {
        completada = await page.evaluate(
          `Boolean(estadoJuego.completadas[${n - 1}])`);
        if (completada) break;
        const r = await page.evaluate(`(${JS_PASO})([${n}, window.__qaR])`);
        pasosLog.push(String(r)); if (!r) break;
        await page.waitForTimeout(30);
      }
      completada = await page.evaluate(
        `Boolean(estadoJuego.completadas[${n - 1}])`);
      expect(completada, `${screenId} completada con aciertos pasos=${pasosLog.join(',')}`).toBe(true);
      await capturar(page, { screenId, idioma, viewport: vp, estado: 'feedback-acierto' });
    }
    afirmarSinErrores(cap, `misiones ${idioma}/${vp}`);
  });
}
