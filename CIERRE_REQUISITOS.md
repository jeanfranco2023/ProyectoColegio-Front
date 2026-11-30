# Cierre de Requisitos — Frontend (`ProyectoColegio-Front`)

- **Rama activa:** `feat/cierre-requisitos-20261129` (basada en `main` commit `91d47b0`)
- **Fecha:** 29/11/2026

---

## 1. Tabla Resumen de Tareas y Requisitos

| ID | Requisito | Estado | Archivos tocados | Pruebas añadidas / verificadas | Cómo verificarlo manualmente |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **T2** | **RF33** Caducidad de contraseña a 90 días (UI) | **Hecho** | `src/app/core/models/auth.model.ts`, `src/app/core/state/auth.store.ts`, `src/app/features/auth/cambiar-password-inicial/cambiar-password-inicial.component.ts` | `auth.store.spec.ts`, `cambiar-password-inicial.component.spec.ts` (8/8) | Iniciar sesión con usuario cuya clave tiene >90 días → el store conserva `passwordExpirada=true` y redirige a `/auth/cambiar-password-inicial`, mostrando el mensaje específico de clave vencida a los 90 días. |
| **T4** | **DF-08** Bundle inicial < 500 kB (lazy loading y CSS) | **Hecho** | `angular.json`, `package.json`, `src/styles.css`, `src/styles/admission-public.css`, `src/styles/material-theme.css`, `src/app/core/utils/lazy-css.util.ts`, `src/app/features/stage9/stage9-shared.css`, `matricula-publica.component.*`, `login.component.ts`, `admin-layout.component.ts`, 5 componentes `stage9/*` y 7 componentes `features/*` | `npm run build` (**Initial total 488.60 kB**, 0 budget warnings) + Vitest completo (42/42 archivos, 173/173 pruebas) | Ejecutar `npm run build` en `frontend/` y verificar `Initial total < 500.00 kB` sin warnings de budget. Navegar a `/auth/login`, `/matricula/inicio` y `/admin/...` comprobando carga diferida de `admission-public.css` y `material-theme.css`. |
| **T6** | **RF32** Recuperación de cuenta en login | **Hecho** | `src/app/core/services/auth.service.ts`, `src/app/features/auth/login/login.component.ts`, `src/app/app.routes.ts`, `src/app/features/auth/restablecer-password/restablecer-password.component.ts`, `src/app/features/auth/restablecer-password/restablecer-password.component.spec.ts` | `restablecer-password.component.spec.ts` + `app.routes.spec.ts` (42/42 archivos, 173/173 Vitest) | En `/auth/login`, pulsar *"¿Olvidaste tu contraseña?"*, enviar correo/usuario y verificar mensaje informativo seguro; abrir `/auth/restablecer-password?token=...` y confirmar cambio de clave + redirección a login. |

---

## 2. SUPUESTOS

1. **DF-08 — Carga diferida de CSS:** Se movieron los estilos pesados específicos de admisión pública (`admission-public.css`) y Angular Material (`material-theme.css`) a archivos `inject: false` en `angular.json`, cargados bajo demanda mediante `ensureLazyStylesheet()` al entrar a sus respectivas rutas (`MatriculaPublicaComponent`, `LoginComponent`, `AdminLayoutComponent`), preservando diseño y funcionalidad idénticos.
2. **DF-08 — Exclusión de archivos de test en Tailwind v4:** Se añadió `@source not './app/**/*.spec.ts';` en `src/styles.css` para que clases arbitrarias presentes solo en archivos `.spec.ts` no inflen el CSS inicial de producción.
3. **RF32 — Respuesta en recuperación sin SMTP:** El modal en `/auth/login` siempre informa de forma uniforme que, si la cuenta existe y hay servicio de correo activo, se enviará el enlace (sin revelar si el correo está registrado); en desarrollo sin SMTP, el backend registra el enlace en log DEBUG.

---

## 3. Resultado de Build y Pruebas (Antes y Después)

### Build de producción (`npm run build`)
- **Antes (reportado en hallazgo DF-08):** `Initial total: 802.87 kB` (excedía presupuesto de `500 kB`).
- **Después (`feat/cierre-requisitos-20261129`):** **Initial total: 488.60 kB** (Estimated transfer size: **110.32 kB**), **0 advertencias de presupuesto**.

```text
Initial chunk files  | Names                          |  Raw size | Estimated transfer size
styles-XC3VB35Z.css  | styles                         | 179.34 kB |                22.22 kB
chunk-IMRADP7G.js    | -                              | 162.68 kB |                47.98 kB
chunk-FA5HJKWQ.js    | -                              |  89.47 kB |                22.65 kB
chunk-SEWUHX5V.js    | -                              |  40.52 kB |                11.78 kB
main-BOTVOJ7A.js     | main                           |   9.58 kB |                 2.88 kB
chunk-S5USGOOQ.js    | -                              |   3.72 kB |                 1.13 kB
chunk-DQ6BKQC5.js    | -                              |   2.26 kB |               647 bytes
chunk-RLXTKNO4.js    | -                              | 816 bytes |               816 bytes
chunk-SPMWOPVR.js    | -                              | 213 bytes |               213 bytes

                     | Initial total                  | 488.60 kB |               110.32 kB
```

### Suite de pruebas unitarias (`npx ng test --watch=false`)
- **Después (`feat/cierre-requisitos-20261129`):** `Test Files  42 passed (42)`, `Tests  173 passed (173)` (0 fallos).

---

## 4. Variables de Entorno Nuevas para Render

- Ninguna nueva en frontend.

---

## 5. Riesgos para el Despliegue y Cómo Revertir

1. **Estilos lazy (`admission-public.css` / `material-theme.css`):** Se generan en el build dentro de `dist/frontend/`; en Render Static Site / CDN se sirven junto al resto de assets. En caso de FOUC breve la primera vez que se abre `/matricula/inicio`, el enlace `<link rel="stylesheet">` queda cacheado en memoria y disco del navegador.
2. **Revertir rama completa:** `git checkout main` (la rama `main` no se ha tocado ni fusionado). Redesplegar desde commit `91d47b0`.

---

## 6. Lista de Commits en `feat/cierre-requisitos-20261129`

- `6d5e245` — `feat(auth): soporte visual de clave vencida en cambio obligatorio (RF33)`
- `dbc92f6` — `perf(frontend): reducir bundle inicial bajo 500 kB extrayendo estilos de admision publica y stage9 (DF-08)`
- `ab95b8d` — `feat(auth): flujo de solicitud y restablecimiento de contraseña en login (RF32)`
- *(Pendiente de este último commit)* — `docs: agregar informe de cierre de requisitos`
