// Catalán desactivado hasta revisión (auditoría fases 0-7, caso 1):
// ni ?idioma=ca ni lo guardado activan el catalán, el botón CA se oculta
// y cambiarIdioma('ca') no hace nada. El contenido CA sigue en el repo.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarArchivos, contenidoReal } from '../ayuda/cargar.js';

beforeAll(async () => {
  history.replaceState(null, '', '/?idioma=ca');
  localStorage.setItem('byte-ia-idioma', 'ca');
  window.BYTE_IA_CATALAN_ACTIVO = false;
  window.BYTE_IA_CA_DATOS = contenidoReal('ca/traducciones');
  await cargarArchivos(
    ['js_contenido.js', 'js_traducciones_ca.js', 'js_idioma.js'],
    {
      bloques: { 'es/textos': contenidoReal('es/textos') },
      antesDeCargar() {
        document.body.innerHTML += `
          <div class="selector-idioma">
            <button data-idioma-opcion="es">ES</button>
            <span class="selector-idioma-separador">|</span>
            <button data-idioma-opcion="ca">CA</button>
          </div>
          <div class="selector-idioma">
            <button data-idioma-opcion="ca">CA</button>
          </div>
          <p id="texto">Saltar al contenido</p>`;
      }
    });
});

describe('catalán desactivado', () => {
  it('queda en castellano pese a ?idioma=ca y a lo guardado', () => {
    expect(window.BYTE_IA_IDIOMA).toBe('es');
    expect(document.documentElement.getAttribute('lang')).toBe('es');
    expect(document.getElementById('texto').textContent).toBe('Saltar al contenido');
    expect(window.BYTE_IA_CA).toEqual({});
  });

  it('oculta y desactiva el botón CA y su separador', () => {
    const boton = document.querySelector('[data-idioma-opcion="ca"]');
    expect(boton.hidden).toBe(true);
    expect(boton.disabled).toBe(true);
    expect(document.querySelector('.selector-idioma-separador').hidden).toBe(true);
  });

  it('cambiarIdioma a catalán no hace nada', () => {
    window.cambiarIdioma('ca');
    expect(window.BYTE_IA_IDIOMA).toBe('es');
  });
});
