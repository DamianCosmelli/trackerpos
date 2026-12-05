# Tracker de Postulaciones

Aplicación de registro de postulaciones de empleo: tabla de postulaciones con filtros, panel de estadísticas y un endpoint para importar un historial desde Excel.

## Stack

- **Next.js** (App Router) — frontend y backend en un solo proyecto.
- **SQLite** vía **Prisma 7** (con driver adapter `@prisma/adapter-better-sqlite3`, ya que Prisma 7 requiere un adapter explícito).
- **shadcn/ui** (variante basada en `@base-ui/react`) + **Tailwind CSS**.
- **Recharts** para los gráficos de estadísticas.
- **exceljs** para parsear el import de Excel.
- **Docker** para desplegar.

## Desarrollo local

```bash
npm install
npx prisma migrate dev   # crea prisma/dev.db y aplica el schema
npm run db:seed          # catálogos iniciales (Plataforma, Formato de Postulación, Perfil)
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000).

## Despliegue con Docker

```bash
docker compose up -d --build
```

Esto construye la imagen, aplica las migraciones y siembra los catálogos automáticamente al arrancar (`docker-entrypoint.sh`), y persiste la base SQLite en `./data/dev.db` (bind mount), por lo que los datos sobreviven a `docker compose down` / reconstrucciones de la imagen.

La app queda disponible en [http://localhost:3000](http://localhost:3000).

Para cambiar el puerto expuesto, editar `ports` en `docker-compose.yml`.

## Modelo de datos

- **Postulacion**: plataforma, estado (Enviado/En Curso/Rechazado/StandBy), fecha de postulación, empresa, puesto, URL del aviso, CV enviado, formato(s) de postulación (multi-select), remuneración bruta + moneda, contacto, fecha de contacto, observaciones.
- **Catálogos configurables** (Plataforma, CV, Formato de Postulación): se pueden extender desde la propia UI al crear o editar una postulación ("Crear ...").
- **Perfil**: link de LinkedIn y portfolio, mostrados en la barra superior con botón de copiar.

## Importar desde Excel

Desde la vista principal, botón "Importar Excel". Se espera el formato histórico:

- Fila de encabezado con columnas `Plataforma`, `Estado`, `Fecha de Post.`, `Empresa`, `Puesto`, `URL Aviso`, columnas booleanas de CV (cualquier nombre, se usan como catálogo), columnas booleanas de Formato (`Form Web`, `Postulacion Directa`, `Email`, `Linkedin Chat`), `Rem. Bruta`, `Fecha de Contacto`, `Observaciones`, `URL`, `usuario`, `pass`.
- Las fechas se interpretan como `DD/MM/YYYY`.
- `URL`, `usuario` y `pass` se concatenan dentro de `Observaciones` (no se guardan como campos propios).
- Las filas superiores con los links de perfil (LinkedIn/GitHub) del excel se ignoran.
- El resultado del import reporta fila por fila los registros que no se pudieron importar (por ejemplo, un estado no reconocido), sin abortar el resto.

## Riesgos conocidos aceptados

- `@prisma/config` (dependencia de `prisma`) arrastra una advisory de `effect` (ReDoS) sin fix disponible en la última versión estable al momento de construir esto; no es alcanzable desde el tráfico de la app (solo afecta al CLI de Prisma).
- `exceljs` depende de `uuid@8` (advisory moderada sobre un parámetro `buf` que `exceljs` no utiliza).
- El contenedor corre como `root` (no se agregó un usuario no-root): para una app single-user en red local, el costo de hacerlo bien (ajustar permisos del volumen montado sin romper la persistencia) no se justificó frente al riesgo. Si se expone la app más allá de la red local, conviene revisar esto.
