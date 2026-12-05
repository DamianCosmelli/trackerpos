# Plan de mejoras por fases

Objetivo: ejecutar, en fases independientes y verificables, las mejoras registradas en `odd/tasks/mejoras.md`.
Rama de trabajo: `feat/mejoras` (creada desde `develop`). Entrega: commits por fase/unidad; PR al revisar.
Stack: Next.js 16 (App Router, Turbopack), React 19, Prisma 7 + better-sqlite3 (SQLite), Base UI, Recharts, exceljs.
Verificación: `npm run lint` + `npm run build` + prueba en navegador real con datos. Ver nota V1 (no hay test runner configurado).

## Verificación de origen (`mejoras.md`)

Se relevó `odd/tasks/mejoras.md` y se auditó el código actual:

- **Lista de postulaciones**: hoy la tabla (`src/components/postulaciones/postulaciones-table.tsx`) no abre detalle al hacer clic en la fila; el estado solo se edita desde el modal (`postulacion-form-dialog.tsx`).
- **Sesión de administración**: no existe. El botón "Importar Excel" vive hoy en la barra principal (`postulaciones-view.tsx`). No hay export a Excel ni backup/restore.
- **Autenticación**: no existe. App single-user sin login. DB en SQLite (`DATABASE_URL="file:./dev.db"`), volumen Docker `./data:/app/data`.
- **Estadísticas**: `src/components/stats/stats-panel.tsx` no muestra leyenda en el pie por estado, la barra por plataforma usa un único color (`var(--color-total)`), y las tarjetas de totales no centran valores.

## Specs (derivadas de `mejoras.md`)

- S1: al hacer clic en una fila de la lista, mostrar los datos de esa postulación en un modal **de solo lectura**.
- S2: poder cambiar el estado directamente desde el listado, sin abrir el editor.
- S3: mover el botón "Importar Excel" a una **sesión de administración**.
- S4: crear botón de **exportar a Excel** en administración.
- S5: crear botón de **descargar backup de la DB** y de **restore** en administración.
- S6: agregar **autenticación de usuario** (sigue siendo single-user; solo capa de seguridad para hosteo, sin recupero self-service).
- S7: **perfil de usuario** para cambiar contraseña.
- S8: script CLI que, dado un nombre de usuario, permita obtener/resetear la contraseña; lo maneja el administrador.
- S9: en "Recuento por estado" mostrar **leyenda de referencias** (etiqueta + color).
- S10: en "Recuento por plataforma", **cada columna con color diferente**.
- S11: en las tarjetas "Total de registros", "Total contactado" y "% contactado", **valores centrados**.

## Fases y tareas

### Fase 1 — Lista de postulaciones (S1, S2) — riesgo bajo — ✅ COMPLETADA (2026-12-05)

- **T1.1 Detalle de solo lectura al clic de fila** (S1)
  - Nuevo `src/components/postulaciones/postulacion-detail-dialog.tsx` (reutiliza `Dialog`).
  - En `postulaciones-table.tsx`: `onRowClick` en `TableRow`; en la celda de acciones y en el link "Abrir aviso" llamar `event.stopPropagation()` para no abrir el detalle.
  - En `postulaciones-view.tsx`: estado `detail` (postulación seleccionada) + dialog.
  - Aceptación: clic en cualquier fila abre modal con todos los campos en modo lectura; clic en Editar/Eliminar/Abrir aviso no abre el detalle; cierra con Escape y botón.
  - Evidencia: navegador real, fila con y sin `urlAviso`.

- **T1.2 Cambio de estado inline en el listado** (S2)
  - Endpoint liviano nuevo `PATCH /api/postulaciones/[id]/estado` con zod `{ estado }` (evita exigir el payload completo del `PATCH` actual).
  - `src/lib/api-client.ts`: `updateEstado(id, estado)`.
  - Celda Estado: control compacto (Select/`Badge` desplegable) que persiste y actualiza la fila de forma optimista con `toast`.
  - Aceptación: cambiar estado desde la fila persiste en DB y refresca sin recargar; filtros y conteos de estadísticas reflejan el nuevo estado; el `PATCH` completo existente sigue funcionando (regresión).
  - Evidencia: cambio de estado + recarga; verificación con /api/stats.

### Fase 2 — Autenticación (S6, S7, S8) — riesgo ALTO (item 2 seguridad, item 1 datos) — ✅ COMPLETADA (2026-12-05)

> Prerequisito: resolver **D1** (contraseña hasheada vs recuperable) antes de implementar.

- **T2.1 Modelo de usuario + migración** (S6)
  - `prisma/schema.prisma`: modelo `Usuario` (id, username `@unique`, passwordHash, **`sessionVersion` `Int` `@default(0)`**, createdAt). `sessionVersion` reemplaza a `passwordUpdatedAt`: al cambiar o resetear la contraseña se incrementa y toda cookie firmada con la versión anterior deja de valer. Migración nueva.
  - Bootstrap del usuario inicial vía script/env (sin contraseña en repo).
- **T2.2 Login / logout + sesión** (S6)
  - Página `/login`; `POST /api/auth/login` (verifica hash), `POST /api/auth/logout`.
  - Cookie httpOnly, `SameSite=Lax`, `Secure` en prod, firmada (HMAC-SHA256 con `AUTH_SECRET`) y con expiración.
  - Hash con `scrypt` de Node (`crypto`) para **no agregar dependencias**.
- **T2.3 Protección de rutas** (S6)
  - Middleware/proxy que exija sesión válida en páginas y APIs, excepto `/login` y assets. API sin sesión → 401; páginas → redirect a `/login`.
  - Leer `node_modules/next/dist/docs/` (convención de middleware/proxy en Next 16) antes de implementar.
- **T2.4 Perfil / cambio de contraseña** (S7)
  - Pantalla o modal que valide contraseña actual + nueva + confirmación; al cambiar, rotar la versión de sesión (invalidar cookies previas).
- **T2.5 Script CLI de administración** (S8)
  - `scripts/set-password.ts` (tsx): `npx tsx scripts/set-password.ts <usuario>` → genera/nueva contraseña, la guarda hasheada y la imprime una vez. (Según D1.)
- Env nuevas: `AUTH_SECRET` (obligatoria). El usuario se crea/resetea con el script CLI; no hay bootstrap por env.
- Aceptación: sin cookie válida toda ruta protegida redirige/401; login/logout funcionan; cambio de contraseña invalida sesiones previas; el script actualiza la contraseña y el login con la nueva funciona.
- Evidencia: flujo completo en navegador + (ideal) tests unitarios de hash y firma de sesión.

### Fase 3 — Sesión de administración (S3, S4, S5) — riesgo ALTO (item 1 datos, item 2 seguridad, item 5 entorno) — ✅ COMPLETADA (2026-12-05)

> Prerequisito: Fase 2 (auth) completa.

- **T3.1 Página `/admin` protegida + link en nav** (S3)
  - Ruta `src/app/admin/page.tsx`; link en `nav-links.tsx` solo con sesión.
- **T3.2 Mover "Importar Excel"** (S3)
  - Quitar `ImportButton` de `postulaciones-view.tsx`; colocarlo en `/admin`.
- **T3.3 Export a Excel** (S4)
  - `GET /api/admin/export` con `exceljs`, columnas equivalentes al formato de import (para que el archivo sea releíble). Botón de descarga en `/admin`.
- **T3.4 Backup de DB** (S5)
  - `GET /api/admin/backup`: copia consistente del SQLite (resolver ruta desde `DATABASE_URL` `file:...`; preferir `VACUUM INTO` o copia con la conexión controlada) y descarga `.db`.
- **T3.5 Restore de DB** (S5)
  - `POST /api/admin/restore` (multipart `.db`): validar cabecera SQLite, guardar backup de seguridad previo, reemplazar la DB y reabrir/avisar reinicio. Documentar el comportamiento elegido.
- Aceptación: import/export/backup/restore operan desde `/admin` y requieren sesión; export genera un archivo que el import puede releer; restore deja la app operativa (o documenta reinicio requerido).
- Evidencia: ciclo backup → modificar datos → restore → datos restaurados; export → import del mismo archivo.

### Fase 4 — Estadísticas (S9, S10, S11) — riesgo bajo — ✅ COMPLETADA (2026-12-05)

- **T4.1 Leyenda en recuento por estado** (S9): `Legend` de Recharts o lista de referencias (label + color) derivada del `ChartConfig`.
- **T4.2 Color por columna en recuento por plataforma** (S10): `<Cell fill={palette[i]}>` por barra; tooltip coherente.
- **T4.3 Centrar valores de totales** (S11): `text-center` en `CardHeader`/`CardTitle` de las tres tarjetas.
- Aceptación: leyenda muestra estado+color correctos; cada plataforma tiene color distinto y coincide con su barra; valores centrados en desktop y mobile.
- Independiente: puede ejecutarse en paralelo a Fases 2/3.

## Orden y dependencias

- S1, S2 → sin dependencias.
- S6, S7, S8 → sin dependencias.
- S3, S4, S5 → dependen de S6 (auth).
- S9, S10, S11 → sin dependencias.

Orden recomendado: **F1 → F2 → F3 → F4** (F4 puede adelantarse/paralelizarse).

## Decisiones y supuestos

- **D1 (crítica, seguridad) — RESUELTA (opción A)**: se guarda la contraseña con hash `scrypt` (nunca reversible) y el script CLI **resetea** a una contraseña nueva que imprime una vez. Se descarta la recuperación de la contraseña exacta por ser una vulnerabilidad.
- **D2**: el export replica las columnas del import (asumido).
- **D3**: "administrador" = el único usuario autenticado; no se agrega rol separado (asumido por single-user S4).
- **D4 — RESUELTA**: restore no requiere reinicio. Se abre una conexión `better-sqlite3` aparte, se guarda un backup de seguridad (`<db>.pre-restore-<ts>.db` junto a la DB), se valida el esquema del archivo subido y se reemplazan las tablas de datos (`DELETE`+`INSERT`) dentro de una transacción, preservando `Usuario`, migraciones y esquema. Prisma ve los cambios en la siguiente consulta. Verificado en runtime.
- **D5 (verificación)**: `odd/tasks/postulaciones-tracker.md` menciona Vitest (`npm test`), pero `package.json` **no** tiene script `test` ni dependencia `vitest`. Verificación actual = lint + build + navegador. Recomendación: agregar Vitest antes de F2 para cubrir hash de contraseña, firma de sesión y validación de backup.

## Verificación por fase

- `npm run lint` — sin errores.
- `npm run build` — compila + TypeScript OK.
- Navegador real (dev server) con datos: recorrer el flujo de la fase y confirmar consola sin errores/warnings.
- F2/F3: tests unitarios (si se agrega Vitest) para hash, sesión y backup/restore.

## Log

- L1: pedido original (verbatim): "ahora verifica el archivo mejoras.md de la carpeta odd/tasks/ Organiza un plan en fases registralo en la carpeta odd/tasks/. Crea una nueva rama de trabajo a partir de develop para ejecutarlo."
- L2 (2026-12-05): verificado `mejoras.md` y auditado el código; plan por fases creado en `odd/tasks/mejoras-plan.md`; rama `feat/mejoras` creada desde `develop`. Hallazgos: no existe auth/admin/export/backup; el detalle de fila y el cambio de estado inline faltan; estadísticas sin leyenda/colores/centrado; discrepancia de runner de tests (D5); decisión D1 pendiente.
- L3 (2026-12-05) — F1 COMPLETADA: detalle read-only al clic de fila (`postulacion-detail-dialog.tsx`, stopPropagation en acciones) y cambio de estado inline (`PATCH /api/postulaciones/[id]/estado`, `updateEstado`, Select compacto en la celda Estado con actualización optimista + revert). Refactor menor: formatters movidos a `src/lib/format.ts`. Verificación: `npm run lint` OK, `npm run build` OK, runtime navegador con datos reales: clic de fila abre el modal, cambio de estado persiste en DB y la consola queda sin errores/warnings. D1 resuelta (opción A: scrypt + script reset).
- L4 (2026-12-05) — F4 COMPLETADA: leyenda de estado con colores (`ChartLegend`/`ChartLegendContent`), barras por plataforma con color propio (`Cell` + `PLATAFORMA_COLORS`) y valores de totales centrados (`text-center`). Verificación: lint/build OK; runtime navegador (/estadisticas): leyenda visible con 3 estados, 3 barras de colores distintos (chart-1/2/3), totales centrados, consola sin errores.
- L5 (2026-12-05) — F2 COMPLETADA: modelo `Usuario` + migración `20261205120000_add_usuario`; `src/lib/password.ts` (scrypt + salt por contraseña, `timingSafeEqual`), `src/lib/session.ts` (HMAC-SHA256, cookie `tracker_session` con userId/sessionVersion/expiresAt), `src/lib/auth.ts` (cookie httpOnly/SameSite=Lax/Secure en prod/7 días, `getSessionUser`, `requireApiSession`), `src/proxy.ts` (protección de páginas y `/api/*` con lista pública `/login`, `/api/auth/{login,logout,session}`, `/api/health`). Rutas login/logout/session/password, `/login`, `/cuenta`, `UserMenu`, `scripts/set-password.ts` (`npm run user:set-password`). Docker: `scripts` copiado, healthcheck a `/api/health`, `AUTH_SECRET` requerido en compose; `/api/auth/session` pública (200 `{username}`) para evitar ruido 401. Verificador independiente: S6/S7/S8 MET. Correcciones aplicadas tras el verificador: open redirect en `next` (validación por origen), side-channel de tiempo en login (hash dummy siempre verificado), matcher de assets ampliado y guard `requireApiSession` en todas las rutas de datos (defensa en profundidad). Runtime verificado: sin sesión `/`→`/login?next=%2F` y API 401; login incorrecto mensaje genérico; login correcto; `/cuenta` valida contraseña actual e incrementa `sessionVersion` (token con versión vieja → 401); logout → `/login`; `/login` autenticado → `/`. lint/build OK, consola sin errores.
- L6 (2026-12-05) — F3 COMPLETADA: página `/admin` (protegida por proxy, link "Administración" en nav) con importar Excel, exportar Excel (`GET /api/admin/export`, columnas equivalentes al import incluyendo `Moneda`), backup (`GET /api/admin/backup`, `VACUUM INTO`) y restore (`POST /api/admin/restore`, multipart, validación de cabecera SQLite + esquema, backup de seguridad y reemplazo transaccional de tablas de datos sin tocar `Usuario`). `ImportButton` movido de la lista a `/admin` (`onImported` opcional). Import acepta y persiste `Moneda`/`Remuneración Bruta` desde el archivo. Runtime: sin sesión `/api/admin/*`→401; export 7.2 KB reimportado (4 filas, 0 errores); backup 86 KB; restore OK con `safetyBackup`; archivo inválido → 400; round-trip preserva `USD` + importe; restore deja `postulaciones=4` y `Usuario` intacto. lint/build OK. Hallazgo del verificador F2 aplicado también: guard `requireApiSession` en todas las rutas de datos.
