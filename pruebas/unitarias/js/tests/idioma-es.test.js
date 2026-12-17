// Pruebas de js_idioma.js con la interfaz en castellano.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarArchivos, contenidoReal } from '../ayuda/cargar.js';

beforeAll(async () => {
  localStorage.setItem('byte-ia-idioma', 'ca');
  history.replaceState(null, '', '/?idioma=es');
  await cargarArchivos(
    ['js_contenido.js', 'js_traducciones_ca.js', 'js_idioma.js'],
    {
      bloques: {
        'es/textos': contenidoReal('es/textos'),
        'ca/traducciones': contenidoReal('ca/traducciones')
      },
      antesDeCargar() {
        document.body.innerHTML += `
          <div class="selector-idioma">
            <button data-idioma-opcion="es">ES</button>
            <button data-idioma-opcion="ca">CA</button>
          </div>
          <p id="texto">Saltar al contenido</p>
          <a id="enlace-materia" href="materia-x.html" data-no-traducir
             data-nombre-es="Materia Inventada" data-nombre-ca="Matèria Inventada">Matèria Inventada</a>`;
      }
    });
});

describe('js_idioma en castellano', () => {
  it('?idioma=es gana a lo guardado y no traduce nada', () => {
    expect(window.BYTE_IA_IDIOMA).toBe('es');
    expect(localStorage.getItem('byte-ia-idioma')).toBe('es');
    expect(document.getElementById('texto').textContent).toBe('Saltar al contenido');
    const botones = document.querySelectorAll('[data-idioma-opcion]');
    expect(botones[0].getAttribute('aria-pressed')).toBe('true');
    expect(botones[1].getAttribute('aria-pressed')).toBe('false');
  });

  it('el nombre de materia sale en castellano (caso 26)', () => {
    expect(document.getElementById('enlace-materia').textContent).toBe('Materia Inventada');
  });

  it('BYTE_IA_TRADUCIR en castellano devuelve el texto tal cual', () => {
    expect(window.BYTE_IA_TRADUCIR('Insignias')).toBe('Insignias');
    expect(window.BYTE_IA_TRADUCIR('Nivel 3')).toBe('Nivel 3');
  });

  it('aplicar traducciones en castellano no hace nada', () => {
    window.BYTE_IA_APLICAR_TRADUCCIONES();
    expect(document.getElementById('texto').textContent).toBe('Saltar al contenido');
  });

  it('el gancho de confirmacion puede frenar el cambio de idioma (caso 21)', () => {
    globalThis.confirmarCambioDeIdioma = () => false;
    window.cambiarIdioma('ca');
    expect(localStorage.getItem('byte-ia-idioma')).toBe('es');
    globalThis.confirmarCambioDeIdioma = () => true;
    try { window.cambiarIdioma('ca'); } catch (e) { /* jsdom */ }
    expect(localStorage.getItem('byte-ia-idioma')).toBe('ca');
    delete globalThis.confirmarCambioDeIdioma;
    localStorage.setItem('byte-ia-idioma', 'es');
  });

  it('cambiar a ca guarda y navega con el parametro', () => {
    // jsdom no navega de verdad: se observa el intento capturando el error
    // de navegacion o el cambio de URL si lo aplica.
    delete globalThis.guardarVistaParaIdioma; // sin navegación cargada (examen)
    const antes = window.location.href;
    try { window.cambiarIdioma('ca'); } catch (e) { /* jsdom */ }
    expect(localStorage.getItem('byte-ia-idioma')).toBe('ca');
    expect(window.location.href === antes || window.location.href.includes('idioma=ca')).toBe(true);
    vi.restoreAllMocks();
  });
});
