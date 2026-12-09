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

## Despliegue en VPS Hostinger con HTTPS

Este flujo genera un paquete para un VPS `linux/amd64`. No modifica el Compose de desarrollo. Antes de preparar las imágenes, confirmá en el VPS:

```bash
uname -m
```

El resultado esperado es `x86_64`. Si es distinto, no continúes con este paquete: hay que ajustar la plataforma de build.

### Preparar el paquete

En una máquina con Bash, Docker Buildx y acceso a Docker Hub y npm registry:

```bash
bash scripts/build-export-vps.sh
bash scripts/package-vps.sh
```

Los scripts crean:

- `dist/trackerpos-amd64.tar.gz`: imagen de TrackerPOS, construida para `linux/amd64`.
- `dist/trackerpos-vps.tar.gz`: paquete único con la imagen de TrackerPOS, Compose, Caddyfile, plantilla de entorno y cargador.

El paquete no contiene el repositorio, `.git`, `.env` real ni la base de datos. Caddy no se exporta: Compose descarga su imagen oficial `caddy:2.11.9-alpine` directamente en el VPS, por lo que este necesita salida de red a Docker Hub.

Transferí `dist/trackerpos-vps.tar.gz` al VPS con el método habitual. En el VPS necesitás Docker Engine, Docker Compose y permitir TCP 80/443 en el firewall de Hostinger y en el firewall del sistema operativo.

### Iniciar en el VPS

Desde el directorio donde copiaste el paquete:

```bash
tar -xzf trackerpos-vps.tar.gz
cd trackerpos-vps
cp .env.example .env
```

Editá `.env`: asigná a `APP_HOST` la IP pública del VPS o un nombre privado que resuelva a esa IP, y reemplazá `AUTH_SECRET` por un valor aleatorio (por ejemplo, `openssl rand -base64 32`). Después ejecutá:

```bash
./scripts/load-app-image.sh
docker compose -f docker-compose.vps.yml pull caddy
docker compose -f docker-compose.vps.yml up -d
docker compose -f docker-compose.vps.yml ps
```

El script carga localmente la imagen de TrackerPOS; Caddy se descarga por separado. Compose no publica el puerto 3000 de la app. SQLite queda persistida en `./data` y Caddy conserva su CA y certificados en los volúmenes `caddy_data` y `caddy_config`.

### Confiar en HTTPS sin dominio

Caddy usa su CA interna, no un certificado confiable públicamente. Para confiar en el certificado desde los clientes, copiá solo el certificado raíz público desde el VPS:

```bash
docker compose -f docker-compose.vps.yml cp \
  caddy:/data/caddy/pki/authorities/local/root.crt \
  ./caddy-root.crt
```

Transferí `caddy-root.crt` a cada cliente e instalalo como autoridad raíz confiable según el sistema operativo o navegador. **No copies ni distribuyas la clave privada de la CA.** Si usás la IP pública como `APP_HOST`, verificá que el certificado incluya esa IP en el SAN; si no, usá un nombre privado resoluble por los clientes.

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
