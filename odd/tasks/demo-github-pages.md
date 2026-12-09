# Demo estática de TrackerPOS en GitHub Pages

Objetivo: publicar una versión demo 100% estática en GitHub Pages desde una rama `preview`, con datos de solo lectura y edición/creación en memoria (sin persistencia), desplegada automáticamente al mergear un PR a la rama `demo`.
Rama de trabajo: `preview` (base: `feat/vps_hosting`, la app actual) | Rama de integración: `demo` | Rama publicada: `gh-pages`.
Entrega: `ask-on-risk` | Verificación: `next build` con `output: 'export'`, `tsc`, servidor estático local y revisión manual. El repo no tiene runner de tests.

## Specs

### S1 — Rama `preview` y flujo de publicación
- Pedido: "creemos una rama  llamada preview, donde generemos la version para que al mergear un PR a la rama demo, cree la version disponible".
- Alcance: `preview` es la rama de trabajo donde vive el fork estático. `demo` es la rama de integración que dispara el deploy. `gh-pages` es la rama publicada por el workflow. `main` no se toca.
- Criterios de aceptación:
  - Un PR de `preview` hacia `demo` mergeado produce la publicación en `gh-pages`.
  - Un push directo a `demo` también publica (misma semántica que el merge).
  - `main` y `feat/vps_hosting` quedan intactos.
  - La demo no depende de un servidor Next, de la base SQLite ni de variables de entorno secretas.
- Verificación: `git branch --list`; revisar el workflow; confirmar que el build de `preview` corre sin `DATABASE_URL`.

### S2 — Build estático exportable
- Pedido: "para poder desplegar en github pages".
- Alcance: configurar `next.config.ts` con `output: 'export'`, `trailingSlash: true`, `images.unoptimized: true`, `basePath` y `assetPrefix` por entorno. Quitar `cacheComponents` y `partialPrefetching`, que la documentación de Next 16 declara incompatibles con `output: 'export'` (`node_modules/next/dist/docs/app/guides/static-exports.md:312`).
- Criterios de aceptación:
  - `npm run build` genera `out/` con `index.html`, `estadisticas/index.html`, `404.html` y sin `out/api`.
  - El sitio funciona servido como archivos estáticos, sin `next start`.
  - Con `NEXT_PUBLIC_BASE_PATH=/trackerpos`, assets y navegación resuelven bajo ese prefijo.
  - `trailingSlash: true` evita 404 en deep links servidos por GitHub Pages.
- Verificación: build local; `Get-ChildItem out`; servir `out/` con un servidor estático y recorrer `/` y `/estadisticas/`.

### S3 — Snapshot de datos de solo lectura
- Pedido: "Se puede usar una db SQLlite para solo lectura de datos?" y "El usuario que leea y edite o cree en memoria, no persista."
- Alcance: script `scripts/export-demo-snapshot.ts` (ejecutado con `tsx`) que lee la base SQLite local vía Prisma y escribe `src/lib/demo/seed.json` con catálogos (`plataformas`, `cvs`, `formatos`, `empresas`, `estados`, `monedas`), `perfil` y `postulaciones` en el shape exacto de `src/lib/types.ts` (reutiliza `postulacionInclude` y `serializePostulacion`).
- Criterios de aceptación:
  - El JSON se commitea; el CI no accede a la base ni ejecuta `prisma generate`.
  - Cada postulación incluye `estado` como código, `empresa` como nombre, `moneda` como código, `cv` y `formatos` anidados, igual que la respuesta actual de `/api/postulaciones`.
  - No incluye `Usuario`, hashes, sesiones ni rutas del filesystem.
  - El script no forma parte del bundle del cliente.
- Verificación: conteos del JSON contra la base; `tsc`; abrir el JSON y comparar una postulación con la respuesta de la API real.

### S4 — Capa de datos en memoria
- Pedido: "El usuario que leea y edite o cree en memoria, no persista."
- Alcance: reemplazar el cuerpo de `src/lib/api-client.ts` por una implementación que conserve **las mismas firmas exportadas**, respaldada por un store en memoria inicializado desde `seed.json`. Los componentes no cambian sus imports.
- Criterios de aceptación:
  - Implementa lectura: `fetchPlataformas`, `fetchCvs`, `fetchFormatos`, `fetchEmpresas`, `fetchEstados`, `fetchMonedas`, `fetchCatalog`, `fetchPostulaciones`, `fetchStats`, `fetchPerfil`.
  - Implementa escritura en memoria: `createPostulacion`, `updatePostulacion`, `deletePostulacion`, `updateEstado`, `createPlataforma`, `createCv`, `createFormato`, `createEmpresa`, `createCatalog`, `updateCatalog`, `deleteCatalog`, `updatePerfil`.
  - `fetchPostulaciones` aplica los mismos filtros que `buildPostulacionWhere` (`src/lib/postulaciones.ts`): `estado` (código), `plataformaId`, `cvId`, `moneda` (código), rango `fechaDesde`/`fechaHasta`, y `q` sobre empresa/puesto/contacto.
  - `fetchStats` se calcula desde el estado en memoria, así que refleja altas, ediciones y borrados sin recargar.
  - Crear, editar, borrar y cambiar estado se reflejan en la UI; al recargar la página todo vuelve al snapshot.
  - `fetchSession` devuelve `null`; `login`, `logout`, `changePassword` e `importExcel` rechazan con un error explícito de "no disponible en la demo".
- Verificación: recorrer alta, edición, borrado, cambio de estado, filtros y estadísticas; recargar y confirmar el reset; `tsc`.

### S5 — Podar superficie incompatible con el export estático
- Alcance: en la rama demo eliminar `src/app/api/**` (26 route handlers), `src/proxy.ts`, `src/app/login`, `src/app/cuenta`, `src/app/admin`, los componentes `src/components/auth/user-menu.tsx`, `src/components/auth/change-password-form.tsx`, `src/components/auth/login-form.tsx`, `src/components/admin/*`, `src/components/postulaciones/import-button.tsx`, y los módulos server-only `src/lib/{prisma,postulaciones,auth,session,password,database-backup,excel-import,import-persist,catalog-route,api-helpers,validation}.ts`. Eliminar también `prisma/`, `prisma.config.ts`, `scripts/set-password.ts` y la clave `"prisma"` de `package.json`, porque `tsconfig` incluye `**/*.ts` y cualquier import roto a `@/generated/prisma` rompe el typecheck del build. Quitar `UserMenu` de `src/app/layout.tsx` y `/admin` de `LINKS` en `src/components/nav-links.tsx`.
- Criterios de aceptación:
  - Ningún archivo del bundle importa `@/generated/prisma`, `better-sqlite3`, `next/headers` ni `next/server`.
  - `next build` pasa en un clon sin `src/generated/prisma` (está en `.gitignore`).
  - La navegación queda en "Postulaciones" y "Estadísticas".
  - Las dependencias de `package.json` se conservan para no regenerar el lockfile; la limpieza de deps es opcional y posterior.
- Verificación: `grep` dirigido de imports prohibidos; build en clon limpio sin `src/generated`; navegar la app.

### S6 — Workflow de deploy a `gh-pages`
- Pedido: "para eso toma el gihub accion que te pase y modificalo".
- Alcance: crear `.github/workflows/deploy-demo.yml` basado en el ejemplo aportado, con estos cambios: disparador `push` a `demo` más `workflow_dispatch` (un PR mergeado a `demo` genera exactamente ese push, y así se evita el doble deploy de combinar `pull_request: closed` con `push`); Node 22 (Next 16 exige `>=20.9.0`); build con `NEXT_PUBLIC_BASE_PATH=/trackerpos`; publicación de `./out` a `gh-pages` con `peaceiris/actions-gh-pages@v4`; `permissions: contents: write`; `concurrency` para cancelar deploys viejos.
- Forma esperada:
  ```yaml
  name: Deploy demo to GitHub Pages

  on:
    push:
      branches: [demo]
    workflow_dispatch:

  permissions:
    contents: write

  concurrency:
    group: gh-pages-demo
    cancel-in-progress: true

  jobs:
    deploy:
      runs-on: ubuntu-latest
      steps:
        - uses: actions/checkout@v7
        - uses: actions/setup-node@v7
          with:
            node-version: '22'
            cache: 'npm'
        - run: npm ci
        - run: npm run build
          env:
            NEXT_PUBLIC_BASE_PATH: /trackerpos
        - uses: peaceiris/actions-gh-pages@v4
          with:
            github_token: ${{ secrets.GITHUB_TOKEN }}
            publish_dir: ./out
            publish_branch: gh-pages
  ```
- Criterios de aceptación:
  - Un merge/push a `demo` construye y publica sin intervención manual.
  - `peaceiris` genera el `.nojekyll`; no hace falta un paso extra.
  - El sitio queda en `https://damiancosmelli.github.io/trackerpos/`.
  - En GitHub, Settings → Pages → Source debe quedar en "Deploy from a branch" → `gh-pages` / root (paso manual del repositorio, fuera del código).
- Verificación: ejecutar el mismo build con las env del workflow; servir `out/` bajo el prefijo `/trackerpos/`; validar el YAML; tras el merge, revisar el run y la URL publicada.

### S7 — Aviso de modo demo y documentación
- Alcance: banner visible "Modo demo: los cambios se guardan solo en memoria" en `src/app/layout.tsx`; sección en `README.md` con el flujo snapshot → `preview` → PR a `demo` → `gh-pages`, cómo regenerar el snapshot, y la configuración de Pages.
- Criterios de aceptación:
  - El visitante entiende que no hay persistencia ni login.
  - El README permite a otra persona regenerar el snapshot y republicar sin leer el código.
  - Se documenta que sin `dev.db` local no se puede regenerar el snapshot y que el JSON commiteado es la fuente de la demo.
- Verificación: revisión visual; seguir el README en un clon limpio.

### S8 — Datos sintéticos para la demo
- Pedido: "puedo generar datos manualmente? para hacer mas atractivo las estadisticas" y "hacelo con variedad de empresas (inventa si necesitas), EN tipo de CV, pone CV Lider, CV Dev, CV DVops, CV Backend" y "No dejes campos vacios en la postulacion."
- Alcance: `scripts/generate-demo-data.ts` (`npm run demo:data`) que parte de `seed.json`, conserva las postulaciones reales, rellena sus campos vacíos y agrega 21 postulaciones sintéticas deterministas distribuidas por estado, plataforma, CV, moneda y mes.
- Criterios de aceptación:
  - El catálogo de CV queda en `CV Lider`, `CV Dev`, `CV DevOps` (corrige el typo "DVops") y `CV Backend`.
  - Empresas nuevas inventadas; los catálogos existentes se conservan.
  - Ninguna postulación deja vacíos `puesto`, `contacto`, `observaciones`, `urlAviso`, `cv`, `formatos`, `remuneracionBruta` ni `moneda`.
  - `fechaContactado` se omite solo en parte de las `ENVIADO`, para que el KPI "% contactado" no quede en 100 %.
  - Todas las referencias (`plataformaId`, `estadoId`, `empresaId`, `cvId`, `monedaId`, `formatoId`) existen en sus catálogos.
  - El script es idempotente: los ids generados llevan prefijo `demo-` y se reemplazan en cada corrida.
- Verificación: validación de referencias y campos vacíos sobre el JSON; correr el script dos veces y comparar el hash; build; revisar la tabla y el panel de estadísticas en el navegador.

### S9 — Excel de importación para pruebas manuales
- Pedido: "puedes crear con esos datos un archivo excel para que lo importe en el ambiente de desarrollo para pruebas manuales."
- Alcance: `scripts/export-demo-excel.ts` (`npm run demo:excel`) que lee `seed.json` y escribe un `.xlsx` compatible con `parseExcelBuffer` de `src/lib/excel-import.ts` (rama `feat/vps_hosting`).
- Contrato del importador que condiciona el layout: fila de encabezado detectada por la celda `Plataforma`; columnas de CV dinámicas entre `URL Aviso` y la primera columna de formato, con el prefijo `CV ` recortado para derivar el nombre del catálogo; toda columna intermedia restante se interpreta como formato; al menos una columna de formato debe existir.
- Criterios de aceptación:
  - El archivo parsea con `parseExcelBuffer` sin errores y sin perder filas.
  - Los valores coinciden con el snapshot en plataforma, estado, fecha, empresa, puesto, URL, CV, formatos, remuneración, moneda, fecha de contacto y observaciones.
  - El archivo es un derivado: se ignora en git y se regenera con un comando.
  - Se documentan los límites heredados del importador (`contacto` no se persiste; los CVs pierden el prefijo `CV `).
- Verificación: correr el parser real extraído de `feat/vps_hosting` contra el archivo generado y comparar fila por fila con el snapshot.

## Tareas

- T1 — S1 — Crear ramas `preview` y `demo` desde `feat/vps_hosting` — ruta: inline — estado: hecho (ramas locales; push a cargo del usuario) — riesgo: none — sin dependencias.
- T2 — S2 — Configurar `output: 'export'`, basePath y quitar cacheComponents/partialPrefetching — ruta: inline — estado: hecho — evidencia: build con y sin `NEXT_PUBLIC_BASE_PATH=/trackerpos`; assets y links con prefijo; `out/estadisticas/index.html` y `404.html` generados — riesgo: item 5 (configuración de entrega) — depende de T1.
- T3 — S3 — Script `export-demo-snapshot.ts` y `seed.json` — ruta: inline — estado: hecho — evidencia: snapshot con 4 postulaciones, 4 plataformas, 2 CVs, 4 formatos, 4 empresas, 4 estados y 3 monedas; sin `Usuario` ni hashes — riesgo: item 1 (datos reales) — depende de T1.
- T4 — S4 — `api-client.ts` en memoria con filtros y stats equivalentes — ruta: inline — estado: hecho — evidencia: alta desde el diálogo (4 → 5 filas), reset a 4 al recargar, filtro por fecha, stats 4/1/25.0 %, navegación cliente sin errores de consola — riesgo: item 6 (sin tests; verificado en navegador) — depende de T3.
- T5 — S5 — Podar API, auth, admin, prisma, scripts server-only y artefactos Docker/VPS — ruta: inline — estado: hecho — evidencia: build en clon simulado sin `.env` ni `src/generated/prisma`; `grep` sin imports server-only; `out/api` ausente — riesgo: item 3 (elimina la superficie de API en la rama demo) — depende de T2 y T4.
- T6 — S6 — Crear `.github/workflows/deploy-demo.yml` — ruta: inline — estado: hecho (archivo creado; ejecución pendiente del push) — riesgo: item 5 (CI y publicación) — depende de T2.
- T7 — S7 — Banner de demo y README — ruta: inline — estado: hecho — evidencia: banner visible y README reescrito para la demo — riesgo: none — depende de T5 y T6.
- T8 — S8 — Datos sintéticos (`generate-demo-data.ts`) — ruta: inline — estado: hecho — evidencia: 25 postulaciones (4 reales enriquecidas + 21 sintéticas); 0 campos vacíos salvo `fechaContactado` en 10; referencias válidas 0 inválidas; ejecución idempotente (hash estable); 60.0 % contactado; filtro por CV DevOps devuelve 6 filas; build y navegador sin errores — riesgo: none — depende de T4.
- T9 — S9 — Excel de importación (`export-demo-excel.ts`) — ruta: inline — estado: hecho — evidencia: `demo-import.xlsx` con 25 filas y 18 columnas; parseado con el `parseExcelBuffer` real de `feat/vps_hosting`: 25 filas, 0 errores, coincidencia campo por campo con el snapshot; archivo ignorado en git — riesgo: item 6 (el contrato de columnas no tiene tests; se verificó con el parser real) — depende de T8.

## Dependencias

1. T1 habilita todo lo demás.
2. T2 y T3 pueden avanzar en paralelo.
3. T4 necesita el `seed.json` de T3.
4. T5 necesita el export de T2 y el cliente en memoria de T4, porque el build falla si se poda antes de reemplazar la capa de datos.
5. T6 solo necesita que el build estático funcione (T2).
6. T7 cierra el flujo después de T5 y T6.

## Riesgos y límites

- **Base de datos y persistencia:** la demo no usa SQLite en el navegador. Con edición en memoria, SQLite no aporta nada: el snapshot JSON cubre lectura y el estado de React cubre escritura. Si más adelante se quiere SQLite en el navegador, el punto de cambio es `src/lib/api-client.ts` y habría que sumar `sql.js`/`wa-sqlite`.
- **CI sin base:** `.github/workflows` no tiene `dev.db`. El snapshot se genera localmente y se commitea; nunca en el workflow.
- **Prisma generado:** `src/generated/prisma` está en `.gitignore`. La rama demo debe quedar sin imports a Prisma para que el build no requiera `prisma generate`.
- **TS incluido por `tsconfig`:** `tsconfig.json` incluye `**/*.ts`, así que dejar `prisma/seed.ts` o `scripts/set-password.ts` con imports a módulos borrados rompe el build.
- **basePath:** el repo es `DamianCosmelli/trackerpos`, por lo que la URL es `https://damiancosmelli.github.io/trackerpos/`. Si se usa un dominio propio o un repo `usuario.github.io`, `NEXT_PUBLIC_BASE_PATH` debe cambiar o quedar vacío.
- **Fetch de assets:** un `fetch` manual no hereda `basePath`; si el snapshot se sirviera como archivo estático habría que prefijarlo. Se evita importando el JSON en el bundle.
- **Rutas estáticas:** `trailingSlash: true` es necesario para que GitHub Pages resuelva deep links. Sin él, `/estadisticas` da 404.
- **Alcance del repo:** la app real no está en `main` (quedó en `feat/vps_hosting`); la demo se basa en esa rama. Esto no modifica el estado del repo, pero conviene decidir si la demo debe seguir a `feat/vps_hosting` o a la rama que finalmente se mergee.
- **Operaciones remotas:** crear ramas y archivos es local. El push de `preview`/`demo`, la creación del PR y la activación de Pages requieren autorización explícita y no se ejecutan en este plan.

## Log

- L1 — Pedido original:
  ```
  hagamos esto:
  - creemos una rama  llamada preview, donde generemos la version para que al mergear un PR a la rama demo, cree la version disponible, para eso toma el gihub accion que te pase y modificalo . 
  - El usuario que leea y edite o cree en memoria, no persista.
  Arma el plan en odd/tasks/
  ```
- L2 — Diagnóstico: la app actual vive en `feat/vps_hosting` (34 archivos en `src/app`, 26 route handlers, catálogos `Empresa`/`Estado`/`Moneda`). `main` y `develop` están en el primer commit y no la contienen, por eso las ramas se crean desde `feat/vps_hosting`.
- L3 — Diagnóstico: `better-sqlite3` es un módulo nativo de Node y no corre en el navegador; SQLite en cliente exigiría `sql.js`/`wa-sqlite` (WASM). Como la edición es en memoria y no persiste, se descarta SQLite en el navegador y se usa un snapshot JSON importado en el bundle.
- L4 — Decisión: el fork estático se implementa reemplazando el cuerpo de `src/lib/api-client.ts` y conservando sus firmas, para no tocar los ~10 componentes consumidores. La app real queda intacta en `feat/vps_hosting`.
- L5 — Decisión: la demo conserva `/` y `/estadisticas`; se quitan login, cuenta, admin, import/export y backup porque dependen de servidor, archivos o Excel. La creación/edición de postulaciones y de catálogos inline sigue funcionando en memoria.
- L6 — Decisión: el workflow se dispara con `push` a `demo` y `workflow_dispatch`. Un PR mergeado a `demo` produce ese push, así que se evita el doble deploy de combinar `pull_request: closed` con `push`, manteniendo el comportamiento pedido.
- L7 — Evidencia: ramas locales `preview` y `demo` creadas desde `feat/vps_hosting`; `main` y `feat/vps_hosting` sin cambios. Push, PR y activación de Pages quedan pendientes de autorización.
- L8 — Autorización: "Ejecuta los cambios necesarios, yo realizo los push, PR y configuraciones." Se implementa en `preview`; no se ejecutan operaciones remotas.
- L9 — T2 evidencia: `output: 'export'`, `trailingSlash`, `basePath` por `NEXT_PUBLIC_BASE_PATH`, `images.unoptimized`; se quitaron `cacheComponents` y `partialPrefetching`. Build OK con prefijo vacío y con `/trackerpos`; los HTML referencian `/trackerpos/_next/...` y `/trackerpos/estadisticas/`.
- L10 — T3 evidencia: `scripts/export-demo-snapshot.ts` usa `better-sqlite3` con SQL directo (no Prisma) para sobrevivir a la poda. Generó `src/lib/demo/seed.json` con 4 postulaciones y catálogos completos; sin `Usuario`, `passwordHash` ni `sessionVersion`.
- L11 — T4 evidencia: `src/lib/api-client.ts` conserva todas las firmas y opera sobre un store en memoria. Verificado en navegador sobre el export real: alta (4 → 5 filas), cierre del diálogo, filtro por fecha (0 filas), limpieza de filtros y reset a 4 filas al recargar. `fetchStats` devolvió 4 registros, 1 contactado y 25.0 %.
- L12 — T5 evidencia: eliminados `src/app/api/**`, `src/proxy.ts`, login/cuenta/admin, componentes de auth/admin/import, 11 módulos server-only, `prisma/`, `prisma.config.ts`, `scripts/set-password.ts` y artefactos Docker/VPS. Build en clon simulado sin `.env` ni `src/generated/prisma`: OK. `eslint`: sin hallazgos.
- L13 — T6/T7 evidencia: workflow con `push` a `demo` + `workflow_dispatch`, Node 22, `NEXT_PUBLIC_BASE_PATH=/trackerpos`, `peaceiris/actions-gh-pages@v4`, `contents: write` y `concurrency`. Banner de demo visible. README reescrito para la demo (snapshot, build, Pages, límites).
- L14 — Corrección detectada en verificación: `partialPrefetching` desactivado hacía que el prefetch de `/estadisticas` pidiera `__next.estadisticas.__PAGE__.txt` (inexistente en el export) y registrara un 404. Se agregó `prefetch={false}` en `nav-links.tsx`; consola limpia y navegación cliente verificada (marcador de sesión sobrevive).
- L15 — Pedido: "puedo generar datos manualmente? para hacer mas atractivo las estadisticas" y "Vamos por la B, hacelo con variedad de empresas (inventa si necesitas), EN tipo de CV, pone CV Lider, CV Dev, CV DVops, CV Backend." y "No dejes campos vacios en la postulacion." Se corrige "DVops" a "CV DevOps" y se avisa. Se decide llenar `fechaContactado` en todo menos 10 de las `ENVIADO` para que el KPI no quede fijo en 100 %; la selección vive en la constante `CONTACTED_ENVIADO_INDEXES`.
- L16 — T8 evidencia: `scripts/generate-demo-data.ts` + `npm run demo:data`. Resultado: 25 postulaciones (4 reales enriquecidas + 21 sintéticas); estados ENVIADO 12 / RECHAZADO 5 / EN_CURSO 5 / STANDBY 3; plataformas Linkedin 9, EmpleosIT 4, ZonaJobs 3, Indeed 3, Glassdoor 2, Bumeran 2, Computrabajo 1, Consultora 1; CVs Dev 7, Lider 6, Backend 6, DevOps 6; 15/25 contactadas (60.0 %). Validación: 0 campos vacíos (salvo `fechaContactado` en 10), 0 referencias inválidas, ids únicos, idempotente (hash estable en dos corridas). `eslint` limpio y build OK.
- L17 — Defecto detectado en verificación visual: con 8 plataformas el `BarChart` de `stats-panel.tsx` mostraba 8 barras pero solo 7 etiquetas (Glassdoor sin nombre) y "Computrabajo" cortada en el borde, porque recharts usa `interval="preserveEnd"` por defecto. Se forzó `interval={0}`, `angle={-35}`, `height={64}` y `margin.left={44}`; captura confirma las 8 etiquetas completas.
- L18 — Pedido: "puedes crear con esos datos un archivo excel para que lo importe en el ambiente de desarrollo para pruebas manuales." T9 implementa `scripts/export-demo-excel.ts` (`npm run demo:excel`). Layout derivado del importador real: Plataforma, Estado, Fecha de Post., Empresa, Puesto, URL Aviso, CV Lider/Dev/DevOps/Backend, Email/Formulario Web/Linkedin Chat/Postulacion Directa, Remuneración Bruta, Moneda, Fecha de Contacto, Observaciones. Verificación: se extrajo `src/lib/excel-import.ts` de `feat/vps_hosting` a un archivo temporal y se ejecutó contra el `.xlsx` generado: 25 filas, 0 errores, coincidencia exacta con el snapshot en los 12 campos comparados. Los temporales se eliminaron antes del commit. Hallazgos heredados del importador: `contacto` nunca se persiste y los nombres de CV pierden el prefijo "CV " (por eso el dev creará "Lider" además de "CV Lider").
