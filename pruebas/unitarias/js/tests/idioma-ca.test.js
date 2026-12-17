// Pruebas de js_idioma.js con la interfaz en catalán.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarArchivos, contenidoReal, esperar } from '../ayuda/cargar.js';

beforeAll(async () => {
  history.replaceState(null, '', '/?idioma=ca');
  window.BYTE_IA_CA_DATOS = contenidoReal('ca/traducciones');
  document.documentElement.style.visibility = 'hidden';
  await cargarArchivos(
    ['js_contenido.js', 'js_traducciones_ca.js', 'js_idioma.js'],
    {
      bloques: {
        'es/textos': contenidoReal('es/textos'),
        'ca/traducciones': contenidoReal('ca/traducciones')
      },
      antesDeCargar() {
        document.title = 'Byte IA: aprende inteligencia artificial con criterio';
        document.head.innerHTML += '<meta name="description" content="Saltar al contenido">';
        document.body.innerHTML += `
          <div class="selector-idioma">
            <button data-idioma-opcion="es">ES</button>
            <button data-idioma-opcion="ca">CA</button>
            <button data-idioma-opcion="fr">FR</button>
          </div>
          <p id="exacto">  Saltar   al contenido  </p>
          <p id="plantilla">Misión 7: Las contraseñas</p>
          <p id="plantilla-nombre">Hola, Ana. Elige una misión y empezamos.</p>
          <p id="digitos">Misiones: 3 de 41</p>
          <p id="sin-traduccion">Esto no esta en el diccionario seguro</p>
          <a id="enlace-materia" href="materia-x.html" data-no-traducir
             data-nombre-es="Materia Inventada" data-nombre-ca="Matèria Inventada">Materia Inventada</a>
          <a id="enlace-sin-ca" href="materia-y.html" data-no-traducir
             data-nombre-es="Solo Castellano">Texto previo</a>
          <a id="enlace-sin-nombre" href="materia-z.html" data-no-traducir
             data-nombre-es="">Texto intacto</a>
          <p id="vacio">   </p>
          <input id="campo" placeholder="Saltar al contenido" title="Saltar al contenido"
                 aria-label="Saltar al contenido">
          <img id="foto" alt="Saltar al contenido">
          <textarea id="entrega">Saltar al contenido</textarea>
          <div class="mensaje-persona"><p id="del-alumno">Saltar al contenido</p></div>
          <div data-no-traducir><p id="protegido">Saltar al contenido</p></div>
          <div contenteditable="true"><p id="editable">Saltar al contenido</p></div>
          <style id="estilo">/* Saltar al contenido */</style>`;
      }
    });
});

describe('js_idioma en catala', () => {
  it('el parametro de la direccion manda y se guarda', () => {
    expect(window.BYTE_IA_IDIOMA).toBe('ca');
    expect(window.idiomaActual()).toBe('ca');
    expect(localStorage.getItem('byte-ia-idioma')).toBe('ca');
    expect(document.documentElement.getAttribute('lang')).toBe('ca');
    expect(document.documentElement.getAttribute('data-idioma')).toBe('ca');
  });

  it('traduce titulo, meta y texto exacto conservando extremos', () => {
    expect(document.title).toContain('aprèn intel·ligència artificial');
    expect(document.querySelector('meta[name="description"]').getAttribute('content'))
      .toBe('Saltar al contingut');
    expect(document.getElementById('exacto').textContent).toBe('  Saltar al contingut  ');
  });

  it('plantillas {n}/{nombre} y digitos se reinsertan traducidos', () => {
    expect(document.getElementById('plantilla').textContent)
      .toBe('Missió 7: Las contraseñas');
    expect(document.getElementById('plantilla-nombre').textContent)
      .toBe('Hola, Ana. Tria una missió i comencem.');
    expect(document.getElementById('digitos').textContent).toBe('Missions: 3 de 41');
  });

  it('el nombre de materia sale en catalan sin estar en el diccionario (caso 26)', () => {
    const enlace = document.getElementById('enlace-materia');
    expect(enlace.textContent).toBe('Matèria Inventada');
    expect(enlace.getAttribute('href')).toBe('materia-x.html');
  });

  it('nombre de materia sin catalán cae al castellano y sin nombre no se toca', () => {
    expect(document.getElementById('enlace-sin-ca').textContent).toBe('Solo Castellano');
    expect(document.getElementById('enlace-sin-nombre').textContent).toBe('Texto intacto');
    // Diccionario ya presente al arrancar: la página no queda oculta (caso 16).
    expect(document.documentElement.style.visibility).toBe('');
  });

  it('sin entrada en el diccionario se queda en castellano (fallback)', () => {
    expect(document.getElementById('sin-traduccion').textContent)
      .toBe('Esto no esta en el diccionario seguro');
    expect(document.getElementById('vacio').textContent).toBe('   ');
  });

  it('traduce atributos placeholder/title/aria-label/alt', () => {
    const campo = document.getElementById('campo');
    expect(campo.getAttribute('placeholder')).toBe('Saltar al contingut');
    expect(campo.getAttribute('title')).toBe('Saltar al contingut');
    expect(campo.getAttribute('aria-label')).toBe('Saltar al contingut');
    expect(document.getElementById('foto').getAttribute('alt')).toBe('Saltar al contingut');
  });

  it('nunca toca textarea, chat del alumnado, protegido ni editable', () => {
    expect(document.getElementById('entrega').textContent).toBe('Saltar al contenido');
    expect(document.getElementById('del-alumno').textContent).toBe('Saltar al contenido');
    expect(document.getElementById('protegido').textContent).toBe('Saltar al contenido');
    expect(document.getElementById('editable').textContent).toBe('Saltar al contenido');
  });

  it('el selector marca el idioma actual e ignora opciones invalidas', () => {
    const botones = document.querySelectorAll('[data-idioma-opcion]');
    expect(botones[0].getAttribute('aria-pressed')).toBe('false');
    expect(botones[1].getAttribute('aria-pressed')).toBe('true');
    expect(botones[2].hasAttribute('aria-pressed')).toBe(false);
    expect(document.querySelector('.selector-idioma').getAttribute('aria-label')).toBe('Idioma');
  });

  it('cambiarIdioma ignora el mismo idioma y valores invalidos', () => {
    window.cambiarIdioma('ca');
    window.cambiarIdioma('fr');
    expect(localStorage.getItem('byte-ia-idioma')).toBe('ca');
  });

  it('el observador traduce el contenido dinamico nuevo', async () => {
    const nuevo = document.createElement('p');
    nuevo.id = 'dinamico';
    nuevo.textContent = 'Saltar al contenido';
    document.body.appendChild(nuevo);
    await esperar(20);
    expect(nuevo.textContent).toBe('Saltar al contingut');
    // Cambios de atributo y de texto tambien
    nuevo.setAttribute('title', 'Saltar al contenido');
    const texto = document.createTextNode('Misión 2: Hola');
    const parrafo = document.createElement('p');
    parrafo.appendChild(texto);
    document.body.appendChild(parrafo);
    await esperar(20);
    expect(nuevo.getAttribute('title')).toBe('Saltar al contingut');
    expect(parrafo.textContent).toBe('Missió 2: Hola');
    texto.nodeValue = 'Saltar al contenido';
    await esperar(20);
    expect(parrafo.textContent).toBe('Saltar al contingut');
  });

  it('BYTE_IA_TRADUCIR traduce cadenas sueltas para el lienzo', () => {
    expect(window.BYTE_IA_TRADUCIR('Insignias')).toBe('Insígnies');
    expect(window.BYTE_IA_TRADUCIR('Nivel 3')).toBe('Nivell 3');
    expect(window.BYTE_IA_TRADUCIR('12 de 42 misiones')).toBe('12 de 42 missions');
    expect(window.BYTE_IA_TRADUCIR('Racha de 2 días')).toBe('Ratxa de 2 dies');
    expect(window.BYTE_IA_TRADUCIR(' y ')).toBe(' i ');
    expect(window.BYTE_IA_TRADUCIR('Esto no esta en el diccionario seguro'))
      .toBe('Esto no esta en el diccionario seguro');
  });

  it('BYTE_IA_APLICAR_TRADUCCIONES reaplica sin duplicar', () => {
    const p = document.createElement('p');
    p.textContent = 'Saltar al contenido';
    document.body.appendChild(p);
    window.BYTE_IA_APLICAR_TRADUCCIONES();
    expect(p.textContent).toBe('Saltar al contingut');
  });
});
