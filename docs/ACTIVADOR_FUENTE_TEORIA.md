# Activador de fuente de teoría (HTML ↔ JSON)

## Valores

| Valor | Comportamiento |
|-------|----------------|
| `html` | Usa `mision.explicacion` de `js_datos.js` (**predeterminado**) |
| `json` | Usa `mision-XX.json` (hace falta servir por **HTTP** y tener `modulos/` en el dist) |
| `auto` | Intenta JSON; si falta o falla, HTML |

## Cómo activarlo

### 1. URL (prioridad máxima)

```
index.html?teoria=json
index.html?teoria=html
index.html?teoria=auto
```

### 2. Consola del navegador

```js
ByteCargadorModulo.fijarFuenteTeoria('json', { vaciarCache: true });
reconstruirActividades();
```

### 3. localStorage

Clave: `byte-ia-fuente-teoria` → `html` | `json` | `auto`

## Inspección

En el DOM, cada bloque de teoría lleva:

```html
<div class="teoria-contenido" data-fuente-teoria="json|html">
```

## Notas

- Las **actividades** no cambian de fuente: siempre el motor JS.
- En `file://` el fetch del JSON suele fallar → usa `html` o sirve la carpeta por HTTP.
- `python3 herramientas/construir_dist.py` debe incluir `modulos/**/*.json`.
