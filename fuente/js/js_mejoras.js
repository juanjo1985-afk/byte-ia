    /* =====================================================================
       15. TRANSPARENCIA Y COMODIDAD: privacidad, salida a otras webs y ajustes de lectura
       ===================================================================== */

    const CLAVE_COMODIDAD = 'chispa-ia-comodidad';

    // «Texto cómodo» y «Menos movimiento» valen para todo el dispositivo, no para un perfil
    function leerComodidad() {
      const comodidad = { texto: false, movimiento: false };
      try {
        const guardado = JSON.parse(localStorage.getItem(CLAVE_COMODIDAD) || '{}');
        comodidad.texto = Boolean(guardado && guardado.texto === true);
        comodidad.movimiento = Boolean(guardado && guardado.movimiento === true);
      } catch (error) { /* sin almacenamiento o con datos raros: se usan los valores por defecto */ }
      return comodidad;
    }

    // Guarda en este dispositivo los ajustes «Texto cómodo» y «Menos movimiento».
    function guardarComodidad(comodidad) {
      try {
        localStorage.setItem(CLAVE_COMODIDAD, JSON.stringify({ texto: Boolean(comodidad.texto), movimiento: Boolean(comodidad.movimiento) }));
      } catch (error) { /* si no se puede guardar, solo vale para esta visita */ }
    }

    // Aplica los ajustes de lectura a la página poniendo o quitando los atributos data-texto y data-movimiento.
    function aplicarComodidad(comodidad) {
      const raiz = document.documentElement;
      if (comodidad.texto) { raiz.setAttribute('data-texto', 'comodo'); } else { raiz.removeAttribute('data-texto'); }
      if (comodidad.movimiento) { raiz.setAttribute('data-movimiento', 'reducido'); } else { raiz.removeAttribute('data-movimiento'); }
    }

    // Abre la ventana de privacidad.
    function abrirPrivacidad() {
      abrirDialogo('ventana-privacidad');
    }

    // Línea de origen del pie de página: «© 2026 …» siempre; la licencia solo si el LICENSE está publicado.
    function actualizarPieOrigen(licenciaPublicada) {
      const licencia = document.getElementById('pie-licencia');
      if (licencia) { licencia.hidden = !licenciaPublicada; }
    }

    // Ficha para familias y docentes; el apartado «Contacto» solo sale si CONTACTO_DE_LA_FICHA tiene texto.
    // Pinta progresión curricular y rúbrica docente desde el JSON (C-08/C-11).
    function pintarGuiaDocente() {
      const zonaProgresion = document.getElementById('progresion-curricular');
      const zonaRubrica = document.getElementById('rubrica-docente');
      if (!zonaProgresion || zonaProgresion.childElementCount > 0) { return; }
      const notaP = document.createElement('p');
      notaP.textContent = PROGRESION_CURRICULAR.nota;
      zonaProgresion.appendChild(notaP);
      const listaHilos = document.createElement('ul');
      PROGRESION_CURRICULAR.hilos.forEach(function (hilo) {
        const elemento = document.createElement('li');
        elemento.textContent = hilo.hilo + ': ' + hilo.vueltas;
        listaHilos.appendChild(elemento);
      });
      zonaProgresion.appendChild(listaHilos);
      const notaR = document.createElement('p');
      notaR.textContent = RUBRICA_DOCENTE_EXAMEN_FINAL.nota;
      zonaRubrica.appendChild(notaR);
      const listaNiveles = document.createElement('ul');
      RUBRICA_DOCENTE_EXAMEN_FINAL.niveles.forEach(function (nivel) {
        const elemento = document.createElement('li');
        elemento.textContent = nivel.nivel + ': ' + nivel.criterio;
        listaNiveles.appendChild(elemento);
      });
      RUBRICA_DOCENTE_EXAMEN_FINAL.porPregunta.forEach(function (entrada) {
        const elemento = document.createElement('li');
        elemento.textContent = entrada.pregunta + ': ' + entrada.criterio;
        listaNiveles.appendChild(elemento);
      });
      zonaRubrica.appendChild(listaNiveles);
    }

    // Abre la ficha para familias y docentes, pintando antes la guía docente.
    function abrirFamilias() {
      pintarGuiaDocente();
      const contacto = (typeof CONTACTO_DE_LA_FICHA === 'string') ? CONTACTO_DE_LA_FICHA.trim() : '';
      document.getElementById('apartado-contacto-ficha').hidden = !contacto;
      document.getElementById('texto-contacto-ficha').textContent = contacto;
      abrirDialogo('ventana-familias');
    }

    // ---------- Aviso antes de salir a otra web ----------

    let enlacePendiente = '';

    // Muestra el aviso de salida antes de abrir un enlace a otra web; solo admite direcciones https.
    function pedirSalida(direccion, aviso) {
      let sitio = '';
      try {
        const url = new URL(direccion);
        if (url.protocol !== 'https:') { return; }
        sitio = url.hostname;
      } catch (error) { return; }
      enlacePendiente = direccion;
      document.getElementById('texto-salida').textContent = textoContenido('este-enlace-te-lleva-a') + sitio + '.';
      const extra = document.getElementById('aviso-salida-extra');
      extra.textContent = aviso || '';
      extra.hidden = !aviso;
      abrirDialogo('ventana-salida');
    }

    // Cierra el aviso y abre la web en una pestaña nueva, sin vínculo con la aplicación (noopener y noreferrer).
    function confirmarSalida() {
      const direccion = enlacePendiente;
      enlacePendiente = '';
      cerrarDialogo('ventana-salida');
      if (direccion) { window.open(direccion, '_blank', 'noopener,noreferrer'); }
    }

    // Cierra el aviso y se queda en la aplicación.
    function cancelarSalida() {
      enlacePendiente = '';
      cerrarDialogo('ventana-salida');
    }

    // Todos los enlaces a otras webs pasan por el aviso (también con clic central o con Ctrl)
    function alPulsarEnlaceExterno(evento) {
      const enlace = evento.target && evento.target.closest ? evento.target.closest('a.enlace-externo') : null;
      if (!enlace) { return; }
      evento.preventDefault();
      if (evento.type === 'auxclick' && evento.button !== 1) { return; }
      pedirSalida(enlace.href, enlace.getAttribute('data-aviso'));
    }

    document.addEventListener('click', alPulsarEnlaceExterno);
    document.addEventListener('auxclick', alPulsarEnlaceExterno);

// Alternativa para navegadores antiguos sin :has(): marca con clases la opción elegida y la que tiene el foco del teclado (el CSS usa :has() cuando existe)
(function () {
  // Devuelve la etiqueta que envuelve a una entrada de opción (radio o casilla), o null si no está dentro de ninguna.
  function etiquetaDe(entrada) { return entrada.closest(textoContenido('label-examen-opcion-label-opcion-label-nivel')); }
  // Marca con la clase «marcada» la etiqueta de cada opción elegida y desmarca las demás.
  function refrescarTodo() {
    document.querySelectorAll(textoContenido('input-type-radio-input-type-checkbox')).forEach(function (entrada) {
      const etiqueta = etiquetaDe(entrada);
      if (etiqueta) { etiqueta.classList.toggle('marcada', entrada.checked); }
    });
  }
  let pendiente = false;
  // Pide un refresco de marcas en el siguiente fotograma; si ya hay uno pendiente, no encola otro.
  function pedirRefresco() { if (pendiente) { return; } pendiente = true; requestAnimationFrame(function () { pendiente = false; refrescarTodo(); }); }
  document.addEventListener('change', function (evento) { if (evento.target && evento.target.tagName === 'INPUT') { refrescarTodo(); } });
  document.addEventListener('focusin', function (evento) {
    const entrada = evento.target; const etiqueta = entrada && entrada.tagName === 'INPUT' ? etiquetaDe(entrada) : null;
    if (!etiqueta) { return; }
    let visible = true; try { visible = entrada.matches(':focus-visible'); } catch (error) { visible = true; }
    etiqueta.classList.toggle('con-foco', visible);
  });
  document.addEventListener('focusout', function (evento) {
    const etiqueta = evento.target && evento.target.tagName === 'INPUT' ? etiquetaDe(evento.target) : null;
    if (etiqueta) { etiqueta.classList.remove('con-foco'); }
  });
  if (window.MutationObserver) { new MutationObserver(pedirRefresco).observe(document.documentElement, { childList: true, subtree: true }); }
})();
