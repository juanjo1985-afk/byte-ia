// Lógica pura del inventario de actividades, separada para poder probarla
// con cobertura (QA-07). El script inventario_actividades.js la usa; este
// archivo no lee ni escribe nada.
'use strict';

// Número de misión de un nombre como «listaTarjetasMision22», o ''.
function misionDeNombre(nombre) {
  const coincidencia = /Mision(\d+)/.exec(nombre);
  return coincidencia ? Number(coincidencia[1]) : '';
}

// True si hay textos repetidos sin distinguir mayúsculas ni espacios.
function hayDuplicados(textos) {
  return textos.length !== new Set(textos.map((t) => t.trim().toLowerCase())).size;
}

// Índice de la opción más larga si es única; -1 si hay empate.
function indiceMasLarga(opciones) {
  const longitudes = opciones.map((o) => o.length);
  const maxima = Math.max(...longitudes);
  return longitudes.filter((x) => x === maxima).length === 1
    ? longitudes.indexOf(maxima) : -1;
}

// Celda CSV entrecomillada, con comillas escapadas y sin saltos de línea.
function celdaCsv(valor) {
  return '"' + String(valor).replace(/"/g, '""').replace(/\n/g, ' ') + '"';
}

module.exports = { misionDeNombre, hayDuplicados, indiceMasLarga, celdaCsv };
