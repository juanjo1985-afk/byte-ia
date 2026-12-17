// Pruebas de js_escuchar.js (lectura en voz alta: velocidad, voces, barras y
// errores) y de js_imagenes_video.js (ilustraciones de respaldo e historia).
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;
let registro;
let sintesisOriginal;
let locucionOriginal;
let metodosVozOriginales;
const porId = (id) => document.getElementById(id);
const barraDe = (numero) => document.querySelector(`.barra-escucha[data-escucha="${numero}"]`);

function ponerVoces(voces) {
  window.speechSynthesis.getVoices = () => voces;
}

function restaurarVoz() {
  window.speechSynthesis = sintesisOriginal;
  Object.assign(window.speechSynthesis, metodosVozOriginales);
  delete window.speechSynthesis.onvoiceschanged;
  window.SpeechSynthesisUtterance = locucionOriginal;
  globalThis.SpeechSynthesisUtterance = locucionOriginal;
}

beforeAll(async () => {
  ({ aplicacion, registro } = await cargarPagina('indice'));
  sintesisOriginal = window.speechSynthesis;
  locucionOriginal = window.SpeechSynthesisUtterance;
  metodosVozOriginales = { ...window.speechSynthesis };
  if (!porId('vista-mision-1')) {
    porId('zona-vistas-mision').appendChild(aplicacion.construirVistaMision(aplicacion.listaMisiones[0]));
  }
  aplicacion.prepararBarrasDeEscucha();
});

afterEach(() => {
  vi.useRealTimers();
  restaurarVoz();
  aplicacion.pararEscucha(false);
  aplicacion.escucha.aviso = null;
  aplicacion.escucha.usandoRespaldo = false;
  aplicacion.escucha.claveVoz = '';
  aplicacion.escucha.velocidad = 'normal';
  window.BYTE_IA_IDIOMA = 'es';
  document.documentElement.removeAttribute('data-tema');
  aplicacion.detenerHistoria();
});

describe('js_escuchar: velocidad, texto y trozos', () => {
  it('disponibilidad, velocidad guardada y ritmo', () => {
    expect(aplicacion.escuchaDisponible()).toBe(true);
    localStorage.removeItem(aplicacion.CLAVE_ESCUCHA);
    expect(aplicacion.leerVelocidadDeEscucha()).toBe('normal');
    aplicacion.guardarVelocidadDeEscucha('rapida');
    expect(aplicacion.leerVelocidadDeEscucha()).toBe('rapida');
    localStorage.setItem(aplicacion.CLAVE_ESCUCHA, 'turbo');
    expect(aplicacion.leerVelocidadDeEscucha()).toBe('normal');
    aplicacion.escucha.velocidad = 'lenta';
    expect(aplicacion.ritmoDeEscucha()).toBe(0.8);
    aplicacion.escucha.velocidad = 'rapida';
    expect(aplicacion.ritmoDeEscucha()).toBe(1.2);
    aplicacion.escucha.velocidad = 'inventada';
    expect(aplicacion.ritmoDeEscucha()).toBe(1);

    const getOriginal = Storage.prototype.getItem;
    const setOriginal = Storage.prototype.setItem;
    Storage.prototype.getItem = () => { throw new Error('sin acceso'); };
    Storage.prototype.setItem = () => { throw new Error('sin acceso'); };
    try {
      expect(aplicacion.leerVelocidadDeEscucha()).toBe('normal');
      expect(() => aplicacion.guardarVelocidadDeEscucha('lenta')).not.toThrow();
    } finally {
      Storage.prototype.getItem = getOriginal;
      Storage.prototype.setItem = setOriginal;
    }
    delete window.speechSynthesis;
    expect(aplicacion.escuchaDisponible()).toBe(false);
    expect(aplicacion.vocesEnEspanol()).toEqual([]);
    restaurarVoz();
  });

  it('normalizarParaVoz quita emoticonos, deletrea siglas y ordinales', () => {
    expect(aplicacion.normalizarParaVoz('🤖 La IA de 6.º de ESO ✨')).toBe('La I A de sexto de E S O');
    expect(aplicacion.normalizarParaVoz('1.º 2.º 3.º 4.º 5.º 9.º')).toBe('primero segundo tercero cuarto quinto 9');
    expect(aplicacion.normalizarParaVoz('  hola\n\n mundo  ')).toBe('hola mundo');
  });

  it('textoDeBloque con negrita inicial, con signo y sin negrita', () => {
    const p = document.createElement('p');
    p.innerHTML = '<strong>Cuidado</strong> con los datos';
    expect(aplicacion.textoDeBloque(p)).toBe('Cuidado.  con los datos');
    p.innerHTML = '<strong>Ojo:</strong> mira bien';
    expect(aplicacion.textoDeBloque(p)).toBe('Ojo:  mira bien');
    p.innerHTML = 'Texto <strong>normal</strong>';
    expect(aplicacion.textoDeBloque(p)).toBe('Texto normal');
    p.textContent = 'Solo texto';
    expect(aplicacion.textoDeBloque(p)).toBe('Solo texto');
  });

  it('bloquesDeTeoria real, ausente y con partes que no se leen', () => {
    const bloques = aplicacion.bloquesDeTeoria(1);
    expect(bloques[0]).toContain('Misión 1:');
    expect(bloques.length).toBeGreaterThan(3);
    expect(aplicacion.bloquesDeTeoria(9999)).toEqual([]);
    const vacia = document.createElement('section');
    vacia.id = 'vista-mision-9999';
    document.body.appendChild(vacia);
    expect(aplicacion.bloquesDeTeoria(9999)).toEqual([]);
    vacia.remove();

    const vista2 = porId('vista-mision-2');
    const htmlOriginal = vista2.innerHTML;
    vista2.innerHTML =
      '<details class="teoria"><div class="teoria-contenido">' +
      '<figure><p>No leer figura</p></figure>' +
      '<h3>Título IA</h3><p><strong>Clave</strong> primera<br>segunda línea</p>' +
      '<ul><li><p>Dentro de lista</p></li><li>Elemento suelto</li></ul>' +
      '<div><strong>Sí puede</strong></div>' +
      '<p>   </p><a class="enlace-glosario" href="#">No leer glosario</a>' +
      '<aside class="recursos-externos"><p>No leer recursos</p></aside>' +
      '</div></details>';
    try {
      const fabricados = aplicacion.bloquesDeTeoria(2);
      expect(fabricados[0]).toContain('Misión 2:');
      expect(fabricados).toContain('Título I A');
      expect(fabricados.some((b) => b.includes('Clave. primera . segunda'))).toBe(true);
      expect(fabricados).toContain('Dentro de lista');
      expect(fabricados).toContain('Elemento suelto');
      expect(fabricados).toContain('Sí puede');
      expect(fabricados.join(' ')).not.toContain('No leer');
    } finally {
      vista2.innerHTML = htmlOriginal;
    }
  });

  it('partirTextoLargo y dividirEnTrozos respetan el maximo', () => {
    const largo = Array.from({ length: 80 }, (_, i) => 'palabra' + i).join(' ') + ', ' +
      Array.from({ length: 80 }, (_, i) => 'otra' + i).join(' ');
    const partes = aplicacion.partirTextoLargo(largo);
    expect(partes.length).toBeGreaterThan(1);
    expect(partes.every((p) => p.length <= aplicacion.MAXIMO_CARACTERES_POR_TROZO)).toBe(true);
    expect(aplicacion.partirTextoLargo('x'.repeat(400)).map((p) => p.length)).toEqual([180, 180, 40]);
    expect(aplicacion.partirTextoLargo('')).toEqual([]);
    expect(aplicacion.partirTextoLargo(',')).toEqual([',']);

    const trozos = aplicacion.dividirEnTrozos([
      'Primera frase corta. Segunda frase también corta',
      'Sin signo final',
      '...',
      '¡Qué bien! ¿Seguimos? Sí: seguimos'
    ]);
    expect(trozos[0]).toContain('Primera frase corta.');
    expect(trozos.some((t) => t.includes('Sin signo final.'))).toBe(true);
    expect(trozos).not.toContain('...');
    const muchos = aplicacion.dividirEnTrozos([largo + '. ' + largo + '.']);
    expect(muchos.length).toBeGreaterThan(2);
    expect(muchos.every((t) => t.length <= aplicacion.MAXIMO_CARACTERES_POR_TROZO)).toBe(true);
    expect(aplicacion.dividirEnTrozos([])).toEqual([]);
  });
});

describe('js_escuchar: voces', () => {
  const google = { name: 'Google español', lang: 'es-ES', localService: false };
  const naturalLocal = { name: 'Voz Natural', lang: 'es_ES', localService: true };
  const localMx = { name: 'Voz local', lang: 'es-MX', localService: true };
  const catalana = { name: 'Voz CA', lang: 'ca-ES', localService: true };

  it('vozValida, pareceVozNatural, clave y puntos', () => {
    expect(aplicacion.vozValida(google)).toBe(true);
    expect(aplicacion.vozValida(null)).toBe(false);
    expect(aplicacion.vozValida({ name: '', lang: 'es-ES' })).toBe(false);
    expect(aplicacion.vozValida({ name: 'undefined voz', lang: 'es-ES' })).toBe(false);
    expect(aplicacion.vozValida({ name: 42, lang: 'es-ES' })).toBe(false);
    expect(aplicacion.vozValida({ name: 'Voz', lang: '' })).toBe(false);
    expect(aplicacion.vozValida({ name: 'Voz', lang: 42 })).toBe(false);
    ['Natural', 'Neural', 'Premium', 'Enhanced', 'mejorada', 'Siri'].forEach((nombre) => {
      expect(aplicacion.pareceVozNatural({ name: 'Voz ' + nombre })).toBe(true);
    });
    expect(aplicacion.pareceVozNatural({ name: 'Voz normal' })).toBe(false);
    expect(aplicacion.claveDeVoz(google)).toBe('Google español|es-ES');
    expect(aplicacion.esVozDeGoogle(google)).toBe(true);
    expect(aplicacion.esVozDeGoogle(naturalLocal)).toBe(false);
    // Privacidad por defecto: ser voz del dispositivo (100) gana a todo lo demás.
    expect(aplicacion.puntosDeVoz(google)).toBe(12);
    expect(aplicacion.puntosDeVoz(naturalLocal)).toBe(110);
    expect(aplicacion.puntosDeVoz(localMx)).toBe(100);
    expect(aplicacion.puntosDeVoz({ name: 'Otra', lang: 'es', localService: false })).toBe(0);
  });

  it('vocesEnEspanol filtra, elegir respeta la elegida y respaldo local', () => {
    ponerVoces([
      google, naturalLocal, localMx, catalana,
      { name: 'undefined', lang: 'es-ES' },
      { name: 'Sin idioma', lang: '' },
      { name: 'Solo es', lang: 'es', localService: false }
    ]);
    expect(aplicacion.vocesEnEspanol().map((v) => v.name))
      .toEqual(['Google español', 'Voz Natural', 'Voz local', 'Solo es']);
    aplicacion.escucha.claveVoz = '';
    // Automática: solo voces del dispositivo, nunca la de internet.
    expect(aplicacion.elegirVozEnEspanol()).toBe(naturalLocal);
    aplicacion.escucha.claveVoz = aplicacion.claveDeVoz(localMx);
    expect(aplicacion.elegirVozEnEspanol()).toBe(localMx);
    // Elección expresa de la voz por internet: se respeta.
    aplicacion.escucha.claveVoz = aplicacion.claveDeVoz(google);
    expect(aplicacion.elegirVozEnEspanol()).toBe(google);
    aplicacion.escucha.claveVoz = 'Desinstalada|es-ES';
    expect(aplicacion.elegirVozEnEspanol()).toBe(naturalLocal);
    expect(aplicacion.vozLocalDeRespaldo()).toBe(naturalLocal);

    ponerVoces([google]);
    aplicacion.escucha.claveVoz = '';
    // Sin voz local ni elección expresa no hay voz: no se lee por internet.
    expect(aplicacion.elegirVozEnEspanol()).toBeNull();
    expect(aplicacion.vozLocalDeRespaldo()).toBeNull();
    ponerVoces([]);
    expect(aplicacion.elegirVozEnEspanol()).toBeNull();
    const getVoicesOriginal = window.speechSynthesis.getVoices;
    window.speechSynthesis.getVoices = undefined;
    expect(aplicacion.vocesEnEspanol()).toEqual([]);
    window.speechSynthesis.getVoices = getVoicesOriginal;
  });

  it('leer/guardar voz elegida y almacenamiento que lanza', () => {
    localStorage.removeItem(aplicacion.CLAVE_VOZ_DE_ESCUCHA);
    expect(aplicacion.leerVozElegida()).toBe('');
    aplicacion.guardarVozElegida('Voz|es-ES');
    expect(aplicacion.leerVozElegida()).toBe('Voz|es-ES');
    aplicacion.guardarVozElegida('');
    expect(aplicacion.leerVozElegida()).toBe('');
    const getOriginal = Storage.prototype.getItem;
    const setOriginal = Storage.prototype.setItem;
    const removeOriginal = Storage.prototype.removeItem;
    Storage.prototype.getItem = () => { throw new Error('sin acceso'); };
    Storage.prototype.setItem = () => { throw new Error('sin acceso'); };
    Storage.prototype.removeItem = () => { throw new Error('sin acceso'); };
    try {
      expect(aplicacion.leerVozElegida()).toBe('');
      expect(() => aplicacion.guardarVozElegida('Voz|es-ES')).not.toThrow();
      expect(() => aplicacion.guardarVozElegida('')).not.toThrow();
    } finally {
      Storage.prototype.getItem = getOriginal;
      Storage.prototype.setItem = setOriginal;
      Storage.prototype.removeItem = removeOriginal;
    }
  });
});

describe('js_escuchar: barras y lectura', () => {
  it('preparar barras crea controles, selectores y aviso de voces', () => {
    vi.useFakeTimers();
    ponerVoces([
      { name: 'Google español', lang: 'es-ES', localService: false },
      { name: 'Voz Natural', lang: 'es-ES', localService: true }
    ]);
    localStorage.setItem(aplicacion.CLAVE_ESCUCHA, 'rapida');
    localStorage.setItem(aplicacion.CLAVE_VOZ_DE_ESCUCHA, 'Voz Natural|es-ES');
    const eventos = [];
    window.speechSynthesis.addEventListener = (tipo, fn) => eventos.push([tipo, fn]);
    aplicacion.escucha.escuchandoVoces = false;
    aplicacion.prepararBarrasDeEscucha();
    expect(eventos.map((e) => e[0])).toContain('voiceschanged');
    const barra = barraDe(1);
    expect(barra.querySelector('.escucha-principal').textContent).toContain('Escuchar');
    expect(barra.querySelector('.escucha-parar').disabled).toBe(true);
    expect(barra.querySelector('.escucha-velocidad').value).toBe('rapida');
    expect(barra.querySelector('.escucha-voz').value).toBe('Voz Natural|es-ES');
    expect([...barra.querySelector('.escucha-voz').options].map((o) => o.textContent))
      .toEqual(['Automática (solo voz del dispositivo)', 'Google español · por internet', 'Voz Natural']);
    vi.advanceTimersByTime(1000);
    expect(barra.querySelector('.escucha-voz').options).toHaveLength(3);

    const selectorVelocidad = barra.querySelector('.escucha-velocidad');
    selectorVelocidad.value = 'lenta';
    selectorVelocidad.dispatchEvent(new Event('change', { bubbles: true }));
    expect(aplicacion.escucha.velocidad).toBe('lenta');
    expect(localStorage.getItem(aplicacion.CLAVE_ESCUCHA)).toBe('lenta');
    const selectorVoz = barra.querySelector('.escucha-voz');
    selectorVoz.value = 'Google español|es-ES';
    selectorVoz.dispatchEvent(new Event('change', { bubbles: true }));
    expect(aplicacion.escucha.claveVoz).toBe('Google español|es-ES');
    expect(localStorage.getItem(aplicacion.CLAVE_VOZ_DE_ESCUCHA)).toBe('Google español|es-ES');
    eventos[0][1]();
  });

  it('preparar sin voz avisa y con onvoiceschanged de respaldo', () => {
    delete window.speechSynthesis;
    delete window.SpeechSynthesisUtterance;
    aplicacion.prepararBarrasDeEscucha();
    expect(barraDe(1).textContent).toContain('no puede leer en voz alta');
    restaurarVoz();
    ponerVoces([{ name: 'Voz ES', lang: 'es-ES', localService: true }]);
    window.speechSynthesis.addEventListener = undefined;
    aplicacion.escucha.escuchandoVoces = false;
    aplicacion.prepararBarrasDeEscucha();
    expect(typeof window.speechSynthesis.onvoiceschanged).toBe('function');
    window.speechSynthesis.onvoiceschanged();
    expect(barraDe(1).querySelector('.escucha-principal')).not.toBeNull();
    restaurarVoz();
  });

  it('actualizar barras en parada, leyendo, pausada, respaldo y aviso', () => {
    ponerVoces([{ name: 'Voz ES', lang: 'es-ES', localService: true }]);
    aplicacion.prepararBarrasDeEscucha();
    const suelta = document.createElement('div');
    suelta.className = 'barra-escucha';
    suelta.setAttribute('data-escucha', '99');
    document.body.appendChild(suelta);
    aplicacion.escucha.estado = 'parada';
    aplicacion.escucha.mision = 0;
    aplicacion.escucha.aviso = { mision: 1, texto: 'Aviso de prueba' };
    aplicacion.actualizarBarrasDeEscucha();
    expect(barraDe(1).querySelector('.escucha-estado').textContent).toBe('Aviso de prueba');
    aplicacion.escucha.estado = 'leyendo';
    aplicacion.escucha.mision = 1;
    aplicacion.escucha.trozos = ['uno', 'dos'];
    aplicacion.escucha.indice = 1;
    aplicacion.escucha.usandoRespaldo = true;
    aplicacion.actualizarBarrasDeEscucha();
    expect(barraDe(1).querySelector('.escucha-principal').textContent).toContain('Pausar');
    expect(barraDe(1).querySelector('.escucha-progreso').textContent).toBe('2 de 2');
    expect(barraDe(1).querySelector('.escucha-estado').textContent)
      .toContain('voz de este dispositivo');
    aplicacion.escucha.estado = 'pausada';
    aplicacion.actualizarBarrasDeEscucha();
    expect(barraDe(1).querySelector('.escucha-principal').textContent).toContain('Seguir');
    expect(barraDe(1).querySelector('.escucha-estado').textContent).toBe('En pausa.');
    suelta.remove();
  });

  it('boton principal empieza, pausa, sigue y parar detiene', () => {
    ponerVoces([{ name: 'Voz ES', lang: 'es-ES', localService: true }]);
    aplicacion.prepararBarrasDeEscucha();
    const antes = registro.hablado.length;
    barraDe(1).querySelector('.escucha-principal').click();
    expect(aplicacion.escucha.estado).toBe('leyendo');
    expect(aplicacion.escucha.mision).toBe(1);
    expect(registro.hablado.length).toBe(antes + 1);
    expect(registro.hablado.at(-1).text).toContain('Misión 1:');
    expect(registro.hablado.at(-1).voice.name).toBe('Voz ES');
    expect(document.querySelector('#vista-mision-1 details.teoria').open).toBe(true);
    barraDe(1).querySelector('.escucha-principal').click();
    expect(aplicacion.escucha.estado).toBe('pausada');
    barraDe(1).querySelector('.escucha-principal').click();
    expect(aplicacion.escucha.estado).toBe('leyendo');
    barraDe(1).querySelector('.escucha-parar').click();
    expect(aplicacion.escucha.estado).toBe('parada');
    expect(barraDe(1).querySelector('.escucha-parar').disabled).toBe(true);
  });

  it('leer hasta el final deja aviso de lectura terminada', () => {
    ponerVoces([{ name: 'Voz ES', lang: 'es-ES', localService: true }]);
    aplicacion.prepararBarrasDeEscucha();
    aplicacion.empezarEscucha(1);
    let vueltas = 0;
    while (aplicacion.escucha.estado === 'leyendo' && vueltas < 200) {
      registro.hablado.at(-1).onend();
      vueltas++;
    }
    expect(vueltas).toBeGreaterThan(1);
    expect(aplicacion.escucha.estado).toBe('parada');
    expect(aplicacion.escucha.aviso.texto).toBe('Lectura terminada.');
    expect(barraDe(1).querySelector('.escucha-estado').textContent).toBe('Lectura terminada.');
  });

  it('empezar mision sin teoria, cambiar de mision y locucion antigua', () => {
    ponerVoces([{ name: 'Voz ES', lang: 'es-ES', localService: true }]);
    aplicacion.prepararBarrasDeEscucha();
    const antes = registro.hablado.length;
    aplicacion.empezarEscucha(9999);
    expect(aplicacion.escucha.estado).toBe('parada');
    expect(registro.hablado).toHaveLength(antes);
    aplicacion.alPulsarEscuchar(1);
    expect(aplicacion.escucha.mision).toBe(1);
    const antigua = registro.hablado.at(-1);
    aplicacion.alPulsarEscuchar(2);
    expect(aplicacion.escucha.mision).toBe(2);
    const indice = aplicacion.escucha.indice;
    antigua.onend();
    antigua.onerror({ error: 'network' });
    expect(aplicacion.escucha.mision).toBe(2);
    expect(aplicacion.escucha.indice).toBe(indice);
    expect(aplicacion.escucha.estado).toBe('leyendo');
  });

  it('sin voz elegida usa idioma de la pagina y ritmo elegido', () => {
    ponerVoces([]);
    aplicacion.prepararBarrasDeEscucha();
    aplicacion.escucha.velocidad = 'rapida';
    const habladosAntes = registro.hablado.length;
    aplicacion.empezarEscucha(1);
    // Sin voz del dispositivo no se lee nada (nada sale a internet) y se avisa.
    expect(registro.hablado).toHaveLength(habladosAntes);
    expect(aplicacion.escucha.estado).toBe('parada');
    expect(aplicacion.escucha.aviso.texto).toContain('No hay una voz de este dispositivo');
    window.BYTE_IA_IDIOMA = 'ca';
    aplicacion.empezarEscucha(1);
    expect(registro.hablado).toHaveLength(habladosAntes);
  });
});

describe('js_escuchar: errores y cambios en marcha', () => {
  it('si falla voz por internet sigue con voz local y luego avisa', () => {
    ponerVoces([
      { name: 'Google español', lang: 'es-ES', localService: false },
      { name: 'Voz Natural', lang: 'es-ES', localService: true }
    ]);
    aplicacion.prepararBarrasDeEscucha();
    aplicacion.cambiarVozDeEscucha('Google español|es-ES'); // elección expresa
    aplicacion.empezarEscucha(1);
    const primera = registro.hablado.at(-1);
    primera.onerror({ error: 'network' });
    expect(aplicacion.escucha.estado).toBe('leyendo');
    expect(aplicacion.escucha.usandoRespaldo).toBe(true);
    expect(aplicacion.escucha.voz.name).toBe('Voz Natural');
    expect(registro.hablado.at(-1).text).toBe(primera.text);
    expect(barraDe(1).querySelector('.escucha-estado').textContent)
      .toContain('voz de este dispositivo');
    registro.hablado.at(-1).onerror({ error: 'network' });
    expect(aplicacion.escucha.estado).toBe('parada');
    expect(aplicacion.escucha.aviso.texto).toContain('No se ha podido leer');
  });

  it('error sin respaldo, interrumpida, cancelada y evento nulo', () => {
    ponerVoces([{ name: 'Google español', lang: 'es-ES', localService: false }]);
    aplicacion.prepararBarrasDeEscucha();
    aplicacion.cambiarVozDeEscucha('Google español|es-ES'); // elección expresa
    aplicacion.empezarEscucha(1);
    registro.hablado.at(-1).onerror({ error: 'network' });
    expect(aplicacion.escucha.estado).toBe('parada');
    expect(aplicacion.escucha.aviso.texto).toContain('No se ha podido leer');

    ['interrupted', 'canceled'].forEach((error) => {
      aplicacion.empezarEscucha(1);
      registro.hablado.at(-1).onerror({ error });
      expect(aplicacion.escucha.estado).toBe('parada');
      expect(aplicacion.escucha.aviso).toBeNull();
    });
    aplicacion.empezarEscucha(1);
    registro.hablado.at(-1).onerror(null);
    expect(aplicacion.escucha.estado).toBe('parada');
    expect(aplicacion.escucha.aviso.texto).toContain('No se ha podido leer');
  });

  it('speak, pause, resume y cancel que lanzan no rompen', () => {
    ponerVoces([{ name: 'Voz ES', lang: 'es-ES', localService: true }]);
    aplicacion.prepararBarrasDeEscucha();
    window.speechSynthesis.speak = () => { throw new Error('sin voz'); };
    aplicacion.empezarEscucha(1);
    expect(aplicacion.escucha.estado).toBe('parada');
    restaurarVoz();
    ponerVoces([{ name: 'Voz ES', lang: 'es-ES', localService: true }]);
    aplicacion.empezarEscucha(1);
    window.speechSynthesis.pause = () => { throw new Error('no pausa'); };
    aplicacion.pausarEscucha();
    expect(aplicacion.escucha.estado).toBe('pausada');
    window.speechSynthesis.resume = () => { throw new Error('no sigue'); };
    aplicacion.reanudarEscucha();
    expect(aplicacion.escucha.estado).toBe('leyendo');
    aplicacion.escucha.estado = 'pausada';
    window.speechSynthesis.cancel = () => { throw new Error('no cancela'); };
    expect(() => aplicacion.pararEscucha()).not.toThrow();
    expect(aplicacion.escucha.estado).toBe('parada');
    restaurarVoz();
  });

  it('cambiar velocidad y voz en marcha relee el trozo; en parada no', () => {
    ponerVoces([
      { name: 'Google español', lang: 'es-ES', localService: false },
      { name: 'Voz Natural', lang: 'es-ES', localService: true }
    ]);
    aplicacion.prepararBarrasDeEscucha();
    aplicacion.empezarEscucha(1);
    const texto = registro.hablado.at(-1).text;
    let antes = registro.hablado.length;
    aplicacion.cambiarVelocidadDeEscucha('lenta');
    expect(registro.hablado).toHaveLength(antes + 1);
    expect(registro.hablado.at(-1).text).toBe(texto);
    expect(registro.hablado.at(-1).rate).toBe(0.8);
    antes = registro.hablado.length;
    aplicacion.cambiarVozDeEscucha('Google español|es-ES');
    expect(registro.hablado).toHaveLength(antes + 1);
    expect(registro.hablado.at(-1).voice.name).toBe('Google español');
    aplicacion.pararEscucha();
    antes = registro.hablado.length;
    aplicacion.cambiarVelocidadDeEscucha('normal');
    aplicacion.cambiarVozDeEscucha('');
    expect(registro.hablado).toHaveLength(antes);
    expect(localStorage.getItem(aplicacion.CLAVE_VOZ_DE_ESCUCHA)).toBeNull();

    // Cambiar en marcha a automática sin voz local: se para y se avisa, no se
    // sigue con la voz por defecto del navegador.
    ponerVoces([{ name: 'Google español', lang: 'es-ES', localService: false }]);
    aplicacion.cambiarVozDeEscucha('Google español|es-ES');
    aplicacion.empezarEscucha(1);
    expect(aplicacion.escucha.estado).toBe('leyendo');
    antes = registro.hablado.length;
    aplicacion.cambiarVozDeEscucha('');
    expect(registro.hablado).toHaveLength(antes);
    expect(aplicacion.escucha.estado).toBe('parada');
    expect(aplicacion.escucha.aviso.texto).toContain('No hay una voz de este dispositivo');
    ponerVoces([
      { name: 'Google español', lang: 'es-ES', localService: false },
      { name: 'Voz Natural', lang: 'es-ES', localService: true }
    ]);
    aplicacion.empezarEscucha(1);
    window.speechSynthesis.cancel = () => { throw new Error('no cancela'); };
    expect(() => aplicacion.cambiarVelocidadDeEscucha('rapida')).not.toThrow();
    expect(() => aplicacion.cambiarVozDeEscucha('Google español|es-ES')).not.toThrow();
    restaurarVoz();
  });

  it('rellenar selectores descarta voz desinstalada y conserva si no hay voces', () => {
    ponerVoces([{ name: 'Voz ES', lang: 'es-ES', localService: true }]);
    aplicacion.prepararBarrasDeEscucha();
    aplicacion.escucha.claveVoz = 'Desinstalada|es-ES';
    aplicacion.rellenarSelectoresDeVoz();
    expect(aplicacion.escucha.claveVoz).toBe('');
    aplicacion.escucha.claveVoz = 'Voz ES|es-ES';
    ponerVoces([]);
    aplicacion.rellenarSelectoresDeVoz();
    expect(aplicacion.escucha.claveVoz).toBe('Voz ES|es-ES');
    expect(barraDe(1).querySelector('.escucha-voz').options).toHaveLength(1);
  });
});

describe('js_imagenes_video: ilustraciones', () => {
  it('dividirEnLineas, escaparTexto y textoDeIlustracion', () => {
    expect(aplicacion.dividirEnLineas('uno dos tres cuatro', 7)).toEqual(['uno dos', 'tres', 'cuatro']);
    expect(aplicacion.dividirEnLineas('', 10)).toEqual([]);
    expect(aplicacion.dividirEnLineas('palabralarga otra', 5)).toEqual(['', 'palabralarga', 'otra']);
    expect(aplicacion.escaparTexto('<a & b>')).toBe('&lt;a &amp; b&gt;');
    const negrita = aplicacion.textoDeIlustracion(10, 20, '<Hola>', 18, '#fff', true);
    expect(negrita).toContain('text-anchor="middle"');
    expect(negrita).toContain('font-weight="700"');
    expect(negrita).toContain('&lt;Hola&gt;');
    const normal = aplicacion.textoDeIlustracion(10, 20, 'Hola', 18, '#fff', false, 'start');
    expect(normal).toContain('text-anchor="start"');
    expect(normal).not.toContain('font-weight');
  });

  it('todas las ilustraciones de respaldo generan SVG completo', () => {
    const dibujos = [
      [aplicacion.dibujarIlustracionComparacion, 'RECETA'],
      [aplicacion.dibujarIlustracionInstruccion, 'cocinero'],
      [aplicacion.dibujarIlustracionAlucinacion, '412 huesos'],
      [aplicacion.dibujarIlustracionUltrafalso, 'REAL'],
      [aplicacion.dibujarIlustracionRedNeuronal, 'Spam 92 %'],
      [aplicacion.dibujarIlustracionTokens, 'sofá'],
      [aplicacion.dibujarIlustracionSuplantacion, 'cuenta-segura.xyz/entra']
    ];
    dibujos.forEach(([dibujar, texto]) => {
      const svg = dibujar();
      expect(svg).toContain('<svg');
      expect(svg).toContain('</svg>');
      expect(svg).toContain(texto);
      expect(svg.length).toBeGreaterThan(500);
    });
    expect(Object.keys(aplicacion.ILUSTRACIONES_DE_RESPALDO)).toHaveLength(7);
    const real = aplicacion.dibujarRetrato(0, false, 'real');
    const falso = aplicacion.dibujarRetrato(0, true, 'falso');
    expect(real).toContain('HOLA');
    expect(falso).toContain('HQL4');
    expect((real.match(/<line/g) || [])).toHaveLength(5);
    expect((falso.match(/<line/g) || [])).toHaveLength(6);
  });

  it('usarImagenDeRespaldo conocida, desconocida, temas y ya usada', () => {
    const conocida = document.createElement('img');
    conocida.setAttribute('data-imagen-docente', 'imagenes/mision1-comparacion.png');
    conocida.alt = 'Comparación';
    aplicacion.usarImagenDeRespaldo(conocida);
    expect(conocida.src.startsWith('data:image/svg+xml')).toBe(true);
    expect(decodeURIComponent(conocida.src)).toContain('RECETA');
    const src = conocida.src;
    aplicacion.usarImagenDeRespaldo(conocida);
    expect(conocida.src).toBe(src);

    document.documentElement.setAttribute('data-tema', 'claro');
    const desconocida = document.createElement('img');
    desconocida.setAttribute('data-imagen-docente', 'imagenes/no-existe.png');
    desconocida.alt = 'Un <robot> & una niña jugando en el parque';
    aplicacion.usarImagenDeRespaldo(desconocida);
    const svgClaro = decodeURIComponent(desconocida.src);
    expect(svgClaro).toContain('#DCE8FF');
    expect(svgClaro).toContain('&lt;robot&gt; &amp;');
    document.documentElement.removeAttribute('data-tema');
    const sinAlt = document.createElement('img');
    sinAlt.setAttribute('data-imagen-docente', 'imagenes/tampoco.png');
    aplicacion.usarImagenDeRespaldo(sinAlt);
    const svgOscuro = decodeURIComponent(sinAlt.src);
    expect(svgOscuro).toContain('#1B2257');
    expect(svgOscuro).toContain('Ilustración');
  });

  it('crearImagenDeIlustracion y prepararImagenes ante error o ya fallada', () => {
    const creada = aplicacion.crearImagenDeIlustracion(
      'imagenes/mision9-phishing.png', 'Mensaje de phishing');
    expect(creada.alt).toBe('Mensaje de phishing');
    expect(creada.width).toBe(640);
    expect(creada.height).toBe(300);
    creada.dispatchEvent(new Event('error'));
    expect(decodeURIComponent(creada.src)).toContain('cuenta-segura.xyz/entra');

    const fallada = document.createElement('img');
    fallada.setAttribute('data-imagen-docente', 'imagenes/mision8-tokens.png');
    fallada.alt = 'Tokens';
    Object.defineProperty(fallada, 'complete', { configurable: true, value: true });
    Object.defineProperty(fallada, 'naturalWidth', { configurable: true, value: 0 });
    const cargada = document.createElement('img');
    cargada.setAttribute('data-imagen-docente', 'imagenes/mision8-tokens.png');
    cargada.alt = 'Tokens cargada';
    Object.defineProperty(cargada, 'complete', { configurable: true, value: true });
    Object.defineProperty(cargada, 'naturalWidth', { configurable: true, value: 640 });
    document.body.appendChild(fallada);
    document.body.appendChild(cargada);
    aplicacion.prepararImagenes();
    expect(fallada.src.startsWith('data:image/svg+xml')).toBe(true);
    expect(cargada.src.startsWith('data:image/svg+xml')).toBe(false);
    cargada.dispatchEvent(new Event('error'));
    expect(cargada.src.startsWith('data:image/svg+xml')).toBe(true);
    fallada.remove();
    cargada.remove();
  });
});

describe('js_imagenes_video: ventana e historia', () => {
  it('abrir y cerrar ventana con showModal/close y respaldo', () => {
    const ventana = porId('ventana-video');
    aplicacion.abrirVentanaVideo();
    expect(ventana.hasAttribute('open')).toBe(true);
    expect(porId('historia-animada').hidden).toBe(false);
    expect(aplicacion.indiceDiapositiva).toBe(0);
    aplicacion.cerrarVentanaVideo();
    expect(ventana.hasAttribute('open')).toBe(false);
    ventana.showModal = undefined;
    ventana.close = undefined;
    aplicacion.abrirVentanaVideo();
    expect(ventana.hasAttribute('open')).toBe(true);
    aplicacion.cerrarVentanaVideo();
    expect(ventana.hasAttribute('open')).toBe(false);
    delete ventana.showModal;
    delete ventana.close;
  });

  it('mostrarDiapositiva limita indice y actualiza botones e indicador', () => {
    const total = aplicacion.listaDiapositivas.length;
    expect(total).toBeGreaterThan(1);
    aplicacion.mostrarDiapositiva(-5);
    expect(aplicacion.indiceDiapositiva).toBe(0);
    expect(porId('boton-diapositiva-anterior').disabled).toBe(true);
    expect(porId('boton-diapositiva-siguiente').disabled).toBe(false);
    expect(porId('indicador-diapositiva').textContent).toBe('Diapositiva 1 de ' + total);
    aplicacion.mostrarDiapositiva(1);
    expect(document.querySelectorAll('.diapositiva.activa')).toHaveLength(1);
    expect(document.querySelector('.diapositiva.activa'))
      .toBe(aplicacion.listaDiapositivas[1]);
    aplicacion.mostrarDiapositiva(999);
    expect(aplicacion.indiceDiapositiva).toBe(total - 1);
    expect(porId('boton-diapositiva-siguiente').disabled).toBe(true);
    expect(porId('indicador-diapositiva').textContent)
      .toBe('Diapositiva ' + total + ' de ' + total);
  });

  it('reproducir, pausar, llegar al final y volver a empezar', () => {
    vi.useFakeTimers();
    const total = aplicacion.listaDiapositivas.length;
    aplicacion.mostrarDiapositiva(0);
    aplicacion.alternarReproduccionHistoria();
    expect(aplicacion.temporizadorHistoria).not.toBeNull();
    expect(porId('boton-reproducir-historia').textContent).toContain('Pausar');
    vi.advanceTimersByTime(7000);
    expect(aplicacion.indiceDiapositiva).toBe(1);
    aplicacion.alternarReproduccionHistoria();
    expect(aplicacion.temporizadorHistoria).toBeNull();
    expect(porId('boton-reproducir-historia').textContent).toContain('Reproducir');
    vi.advanceTimersByTime(14000);
    expect(aplicacion.indiceDiapositiva).toBe(1);

    aplicacion.mostrarDiapositiva(total - 2);
    aplicacion.alternarReproduccionHistoria();
    vi.advanceTimersByTime(7000);
    expect(aplicacion.indiceDiapositiva).toBe(total - 1);
    vi.advanceTimersByTime(7000);
    expect(aplicacion.temporizadorHistoria).toBeNull();
    expect(porId('boton-reproducir-historia').textContent).toContain('Ver otra vez');
    aplicacion.alternarReproduccionHistoria();
    expect(aplicacion.indiceDiapositiva).toBe(0);
    expect(aplicacion.temporizadorHistoria).not.toBeNull();
    aplicacion.alCerrarVentana();
    expect(aplicacion.temporizadorHistoria).toBeNull();
    aplicacion.detenerHistoria();
    expect(porId('boton-reproducir-historia').textContent).toContain('Reproducir');
  });
});
