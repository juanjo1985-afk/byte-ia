# Despliegue de ensayo: paquete preparado, sin desplegar

Preparado el 17 dic 2026 a petición de Juanjo. **No se ha desplegado
nada**: no hay cuenta creada, ni push, ni proveedor ni dominio elegidos.
La puerta legal consta abierta (`LICENCIA_PUBLICADA=true`) por aprobación
del responsable sin revisión jurídica externa, y eso no autoriza por sí
solo el despliegue.

## Generar el paquete

```bash
python3 herramientas/preparar_despliegue_ensayo.py \
  --salida byte-ia-despliegue-ensayo.zip --probar-local
```

Genera `dist-publico/` y empaqueta en un zip reproducible la web pública
exacta más las cabeceras de seguridad por proveedor estático: `_headers`
(Netlify y Cloudflare Pages), `vercel.json` (Vercel) y `.htaccess`
(Apache con `mod_headers`), el léeme de despliegue y un manifiesto
SHA-256. Sin material privado del docente. Con `--probar-local` sirve el
paquete en local y comprueba que llegan las cabeceras reales y que las
páginas ES/CA responden; eso no sustituye comprobarlas en el proveedor.

GitHub Pages no admite cabeceras propias: si se elige, protege solo la
CSP que ya llevan las páginas en `<meta>` (sin `frame-ancestors`).

## Lista de comprobación (decisión de Juanjo)

1. Proveedor: Netlify, Cloudflare Pages, Vercel, Apache propio u otro
   estático con cabeceras propias.
2. Dominio: subdominio del proveedor para el ensayo o dominio propio.
3. Subir el contenido del zip con `index.html` en la raíz del sitio.
4. Comprobar en la URL de ensayo las cabeceras reales:
   Content-Security-Policy con `frame-ancestors 'none'`,
   X-Content-Type-Options, X-Frame-Options, Referrer-Policy,
   Permissions-Policy, Cross-Origin-Opener-Policy y
   Cross-Origin-Resource-Policy.
5. Abrir la web en ES y en CA (`?idioma=ca`), jugar una misión y el
   examen; confirmar que no se pide ninguna cuenta. Escenario: familias
   en casa; los datos no salen del dispositivo de cada familia.
6. Solo con HTTPS confirmado en el dominio definitivo, añadir HSTS;
   nunca antes.
7. Si algo falla, retirar el ensayo: no hay servidor con datos que
   limpiar.

Pendiente honesto: las cabeceras reales del proveedor elegido y la
autorización final de publicación siguen en manos de Juanjo.
