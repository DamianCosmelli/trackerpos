# Tracker de Postulaciones — demo estática

Versión demo de la aplicación, pensada para publicarse en GitHub Pages. Es un export **100% estático**: no hay servidor, no hay base de datos en runtime y no hay autenticación.

Los datos se leen de un snapshot JSON commiteado y las altas, ediciones y borrados viven **solo en memoria**. Al recargar la página, todo vuelve al snapshot.

> La aplicación completa (SQLite + Prisma, login, admin, import/export, despliegue Docker/VPS) vive en la rama `feat/vps_hosting`. Esta rama (`preview` → `demo`) es el fork estático para la demo.

## Stack

- **Next.js** (App Router) con `output: "export"`.
- **React** + **Tailwind CSS** + **shadcn/ui** (variante basada en `@base-ui/react`).
- **Recharts** para los gráficos de estadísticas.
- Sin Prisma, sin `better-sqlite3` y sin route handlers en el bundle.

## Datos de la demo

- `src/lib/demo/seed.json`: snapshot de catálogos, perfil y postulaciones. Es la única fuente de datos de la demo.
- `src/lib/api-client.ts`: misma superficie que el cliente real, pero respaldada por un store en memoria inicializado desde el snapshot.
- `scripts/export-demo-snapshot.ts`: genera el snapshot leyendo una base SQLite con `better-sqlite3` (sin Prisma).

### Regenerar el snapshot

El script necesita un archivo SQLite con el schema de la app. Por defecto usa `dev.db` en la raíz del repo:

```bash
npm run demo:snapshot
# o bien:
npx tsx scripts/export-demo-snapshot.ts [ruta-a-la-db] [ruta-de-salida]
```

El JSON resultante se commitea. El workflow de GitHub Actions **no** accede a ninguna base: la demo usa el snapshot versionado.

### Datos de ejemplo

`npm run demo:data` enriquece el snapshot con datos sintéticos reproducibles: rellena los campos vacíos de las postulaciones reales y agrega 21 postulaciones de muestra con empresas, puestos, contactos y fechas variadas.

Es idempotente: los registros generados usan ids con prefijo `demo-`, así que volver a correrlo los reemplaza en lugar de duplicarlos. Las postulaciones reales se conservan.

```bash
npm run demo:data
```

Ojo: `npm run demo:snapshot` vuelve a leer la base y descarta los datos sintéticos. El orden es snapshot y después datos.

La constante `CONTACTED_ENVIADO_INDEXES` controla cuántas postulaciones en estado `ENVIADO` ya recibieron respuesta. Se mantiene por debajo del total a propósito, para que el KPI "% contactado" no quede fijo en 100 %.

### Excel para pruebas manuales

`npm run demo:excel` genera `demo-import.xlsx` con las mismas postulaciones, en el formato que espera el importador de la aplicación completa (`POST /api/import`, campo `file`).

```bash
npm run demo:excel                      # 25 filas: reales + sintéticas
npm run demo:excel -- --synthetic-only  # solo las 21 sintéticas
npm run demo:excel -- ruta/salida.xlsx  # ruta alternativa
```

El archivo está en `.gitignore`: es un derivado del snapshot, no una fuente.

Para importarlo: levantar el ambiente de desarrollo con el importador disponible (rama `feat/vps_hosting`), entrar con sesión iniciada y subir el archivo desde la pantalla de importación. El archivo no incluye datos de acceso.

Dos límites que vienen del importador, no de este export:

- **`contacto` no se importa.** El flujo de importación no persiste ese campo, así que las postulaciones quedan sin contacto.
- **Los CVs pierden el prefijo `CV `.** El importador deriva el nombre del CV del encabezado quitando ese prefijo, así que en la base quedan como `Lider`, `Dev`, `DevOps` y `Backend`. La app completa ya tiene `CV Lider` en su catálogo, por lo que el import crea `Lider` como uno nuevo.

Importar las 25 filas sobre una base que ya tiene las 4 postulaciones reales las duplica. Usá `--synthetic-only` si querés evitar eso.

## Desarrollo local

```bash
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000). No hace falta base de datos.

## Build y despliegue en GitHub Pages

```bash
npm run build
```

Genera `out/` con el sitio estático. Para publicar en `https://damiancosmelli.github.io/trackerpos/`, el build debe usar el prefijo del repositorio:

```bash
NEXT_PUBLIC_BASE_PATH=/trackerpos npm run build
```

### Workflow

`.github/workflows/deploy-demo.yml` publica en la rama `gh-pages` cuando:

- se hace push a la rama `demo` (un PR de `preview` mergeado a `demo` produce ese push), o
- se ejecuta manualmente con `workflow_dispatch`.

Pasos manuales en el repositorio, una sola vez:

1. Crear y pushear las ramas `preview` y `demo`.
2. Settings → Pages → Source: **Deploy from a branch** → rama `gh-pages`, carpeta `/ (root)`.
3. Mergear un PR de `preview` a `demo` y verificar el run del workflow.

Si se usa un dominio propio o un repositorio `usuario.github.io`, ajustar `NEXT_PUBLIC_BASE_PATH` (o dejarlo vacío).

## Qué funciona en la demo

- Tabla de postulaciones con filtros por texto, estado, plataforma, CV, moneda y rango de fechas.
- Alta, edición, borrado y cambio de estado, reflejados al instante.
- Creación de catálogos inline (plataforma, empresa, CV, formato) al cargar una postulación.
- Edición del perfil (LinkedIn / portfolio).
- Panel de estadísticas calculado desde el estado en memoria.

## Qué no está disponible

- Login, cambio de contraseña y sesiones.
- Importación desde Excel, exportación a Excel, backup y restauración.
- Persistencia: cualquier cambio se pierde al recargar.

## Modelo de datos

- **Postulacion**: plataforma, estado (Enviado / En Curso / Rechazado / StandBy), fecha de postulación, empresa, puesto, URL del aviso, CV enviado, formato(s), remuneración bruta + moneda, contacto, fecha de contacto y observaciones.
- **Catálogos**: plataforma, CV, formato, empresa, estado y moneda.
- **Perfil**: links de LinkedIn y portfolio, mostrados en la barra superior con botón de copiar.
