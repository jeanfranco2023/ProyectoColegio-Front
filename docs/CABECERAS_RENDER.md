# Cabeceras de seguridad del frontend en Render (RNF03)

El backend ya envía CSP, X-Frame-Options y nosniff. El frontend (sitio estático) debe enviarlas desde el hosting.
Se configuran en el panel de Render: servicio del frontend → Settings → Headers (Path `/*`). Si el servicio se
administra con Blueprint, usar el bloque `headers` de `render.yaml` del final.

## Cabeceras (Path: /*)

| Header | Valor |
| --- | --- |
| Content-Security-Policy | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://images.unsplash.com; font-src 'self' data:; connect-src 'self' https://shuji-backend.onrender.com; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self' https://sandbox.mercadopago.com.pe https://www.mercadopago.com.pe; frame-ancestors 'none'` |
| X-Frame-Options | `DENY` |
| X-Content-Type-Options | `nosniff` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Permissions-Policy | `camera=(), microphone=(), geolocation=()` |

Orígenes usados por la aplicación (revisados en el código): API `https://shuji-backend.onrender.com/api/v1`,
imágenes de `images.unsplash.com`, fuente Inter local (`/inter-latin-variable.woff2`), descargas con `blob:` y
redirección a `sandbox.mercadopago.com.pe` (navegación, no carga de recursos).

## Si algo se bloquea
1. Abrir la consola del navegador y buscar "Refused to ..." (violaciones de CSP).
2. `script-src 'self'` puede bloquear el `onload` que Angular inserta al incrustar el CSS crítico. Si ocurre, agregar
   `'unsafe-inline'` solo a `script-src` o desactivar la incrustación de CSS crítico
   (`optimization.styles.inlineCritical: false` en `angular.json`). No quitar la CSP.
3. No relajar `frame-ancestors 'none'` ni X-Frame-Options.

## Verificación
```
curl -sI https://<URL-DEL-FRONTEND> | grep -iE "content-security-policy|x-frame-options|x-content-type-options|referrer-policy"
```
Deben aparecer las cabeceras. Luego probar en el navegador: login, dashboard, imágenes, descarga de PDF y
matrícula pública, sin errores de CSP en la consola.

## Bloque `render.yaml` (solo si el servicio usa Blueprint)
```yaml
    headers:
      - path: /*
        name: X-Frame-Options
        value: DENY
      - path: /*
        name: X-Content-Type-Options
        value: nosniff
      - path: /*
        name: Referrer-Policy
        value: strict-origin-when-cross-origin
      - path: /*
        name: Permissions-Policy
        value: camera=(), microphone=(), geolocation=()
      - path: /*
        name: Content-Security-Policy
        value: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://images.unsplash.com; font-src 'self' data:; connect-src 'self' https://shuji-backend.onrender.com; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self' https://sandbox.mercadopago.com.pe https://www.mercadopago.com.pe; frame-ancestors 'none'"
```
