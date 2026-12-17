// Pruebas de js_idioma.js en catalán cuando falta el diccionario de
// traducción.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarArchivos, contenidoReal, esperar } from '../ayuda/cargar.js';

beforeAll(async () => {
  history.replaceState(null, '', '/?idioma=ca');
  // Sin js_traducciones_ca.js: window.BYTE_IA_CA no existe.
  await cargarArchivos(['js_contenido.js', 'js_idioma.js'], {
    bloques: { 'es/textos': contenidoReal('es/textos') },
    antesDeCargar() {
      document.body.innerHTML += '<p id="texto">Saltar al contenido</p>';
    }
  });
});

describe('js_idioma ca sin diccionario', () => {
  it('la pagina se queda en castellano sin errores y el selector vale', async () => {
    expect(window.BYTE_IA_IDIOMA).toBe('ca');
    expect(document.getElementById('texto').textContent).toBe('Saltar al contenido');
    window.BYTE_IA_APLICAR_TRADUCCIONES();
    const p = document.createElement('p');
    p.textContent = 'Saltar al contenido';
    document.body.appendChild(p);
    await esperar(20);
    expect(p.textContent).toBe('Saltar al contenido');
  });

  it('si el diccionario llega tarde, reaplicar traduce lo pintado', () => {
    window.BYTE_IA_CA = { 'Saltar al contenido': 'Saltar al contingut' };
    window.BYTE_IA_APLICAR_TRADUCCIONES();
    expect(document.getElementById('texto').textContent).toBe('Saltar al contingut');
  });
});
