# Ejemplo de cabeceras HTTP para un futuro despliegue (SEG-V3-10)

No se ha desplegado nada: la puerta legal consta abierta
(`LICENCIA_PUBLICADA=true`) por aprobación del responsable, pero no se ha
elegido proveedor ni autorizado el despliegue. El paquete de ensayo ya
está preparado con estas cabeceras en `_headers`, `vercel.json` y
`.htaccess` (ver `docs/guia/despliegue-ensayo.md`). Cuando haya despliegue autorizado en un servidor estático
que permita cabeceras propias, debería enviar estas, coherentes con la
CSP que ya llevan las páginas en `<meta>` (la de cabecera añade
`frame-ancestors 'none'`, que en `<meta>` no funciona):

```
Content-Security-Policy: default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; object-src 'none'; frame-src 'none'; child-src 'none'; worker-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(self), geolocation=()
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
```

## Cómo ponerlas según el servidor (ejemplos, sin elegir ninguno)

Archivo `_headers` (alojamientos estáticos que lo soportan):

```
/*
  Content-Security-Policy: default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; object-src 'none'; frame-src 'none'; child-src 'none'; worker-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(self), geolocation=()
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
```

nginx:

```nginx
add_header Content-Security-Policy "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; object-src 'none'; frame-src 'none'; child-src 'none'; worker-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header Referrer-Policy "no-referrer" always;
add_header Permissions-Policy "camera=(), microphone=(self), geolocation=()" always;
add_header Cross-Origin-Opener-Policy "same-origin" always;
add_header Cross-Origin-Resource-Policy "same-origin" always;
```

Apache (`.htaccess`, con `mod_headers`):

```apache
Header always set Content-Security-Policy "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; object-src 'none'; frame-src 'none'; child-src 'none'; worker-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'"
Header always set X-Content-Type-Options "nosniff"
Header always set X-Frame-Options "DENY"
Header always set Referrer-Policy "no-referrer"
Header always set Permissions-Policy "camera=(), microphone=(self), geolocation=()"
Header always set Cross-Origin-Opener-Policy "same-origin"
Header always set Cross-Origin-Resource-Policy "same-origin"
```

Notas: `microphone=(self)` solo si se usa el reconocimiento de voz del
navegador; si no, `microphone=()`. HSTS (`Strict-Transport-Security`)
solo con HTTPS confirmado en el dominio definitivo, nunca antes. La
CSP sigue siendo parcial a propósito: permite el código en línea de la
propia página (`'unsafe-inline'`), como la de `<meta>`; endurecerla
exige sacar ese código a archivos, trabajo aparte. En GitHub Pages no
se pueden poner cabeceras propias: haría falta un proxy o cambiar de
alojamiento; la CSP en `<meta>` sigue protegiendo la página. Antes de
publicar, comprobar las cabeceras reales del despliegue de prueba con
`pruebas/prueba_csp.py` y una petición real al servidor elegido.
