// Allowlist única de consola/red (auditoría fases 0-7, caso 3).
// Estricto también con avisos: pageerror, console.error y console.warning
// hacen fallar, salvo estos 404 conocidos: imágenes opcionales del docente
// (imagenes/*.png, respaldo SVG) y explicacion.mp4 (respaldo diapositivas).
// Gemela de pruebas/allowlist.py; ambas deben decir lo mismo.
export const RED_CONOCIDA = [/\/imagenes\/[\w.-]+\.png$/, /\/explicacion\.mp4$/];

export function esRedConocida(url: string): boolean {
  return RED_CONOCIDA.some((patron) => patron.test(url || ''));
}
