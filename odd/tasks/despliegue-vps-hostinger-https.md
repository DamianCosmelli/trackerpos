# Plan de despliegue de TrackerPOS en Hostinger con HTTPS

Objetivo: preparar una variante de despliegue para un VPS clásico de Hostinger, con imágenes `linux/amd64`, HTTPS sin dominio y un paquete comprimido que se pueda copiar y ejecutar sin transferir el repositorio.
Rama: `feat/vps_hosting` | Entrega: `ask-on-risk` | Verificación: Bash, Docker Buildx y Docker Compose.

## Specs

### S1 — HTTPS sin dominio y sin alterar el Compose local
- Pedido: "admita https sin dominio, con caddy"
- Alcance: agregar una configuración de Compose específica para VPS que ejecute la app detrás de Caddy. Mantener el Compose actual para desarrollo local.
- Criterios de aceptación:
  - La app no publica su puerto 3000 al host; Caddy es el único servicio que publica TCP 80/443 para HTTP/HTTPS.
  - Caddy termina TLS con su CA interna, sin requerir un dominio público.
  - Se puede configurar un host alcanzable por los clientes, usando la IP pública del VPS o un nombre privado que resuelva a esa IP.
  - Documentar que los clientes deben confiar explícitamente en la CA raíz de Caddy; HTTPS con CA interna no genera confianza pública automática.
  - Persistir los datos de la app y el estado/CA de Caddy en volúmenes o rutas del host.
- Verificación: validar la configuración Compose; comprobar certificado, SAN y acceso HTTPS desde un cliente que confíe en la CA; verificar persistencia tras reiniciar los servicios.

### S2 — Construir y exportar la imagen de TrackerPOS
- Pedido: "script que Cree la imagen de docker y la exporte"
- Alcance: crear un script para construir la imagen de TrackerPOS para `linux/amd64` y exportarla en un archivo comprimido. Caddy no se incluye en este archivo.
- Criterios de aceptación:
  - Antes de preparar las imágenes, comprobar `uname -m` en el VPS; el valor esperado es `x86_64`. Si es distinto, detener el flujo y revisar la plataforma objetivo.
  - La compilación se realiza para la arquitectura del VPS desde la máquina de preparación; no se convierte una imagen de otra arquitectura.
  - El archivo exportado contiene solo la imagen de TrackerPOS con su etiqueta documentada.
  - El VPS carga la imagen de TrackerPOS desde el archivo; Caddy se descarga del registry directamente en el VPS.
- Verificación: `bash -n` sobre el script; comprobar `uname -m` en el VPS; inspeccionar la plataforma de TrackerPOS; probar carga en un Docker Engine aislado.

### S3 — Generar un paquete comprimido de despliegue
- Pedido: "script cree un archivo comprimido con todo lo requerido para desplegar en un vps. De manera que copie ese archivo en el vps , lo descomprima y pueda levantar la aplicacion."
- Alcance: crear un script que reúna la configuración de ejecución, el cargador de imágenes y el archivo de imágenes en un único paquete transferible.
- Contenido mínimo esperado:
  ```text
  trackerpos-vps/
  ├── docker-compose.vps.yml
  ├── Caddyfile
  ├── .env.example
  ├── images/
  │   └── trackerpos-amd64.tar.gz
  └── scripts/
      └── load-app-image.sh
  ```
- Criterios de aceptación:
  - El VPS necesita Docker Engine, Docker Compose, el paquete extraído, un `.env` configurado y conectividad al registry para descargar Caddy.
  - Compose evita descargar TrackerPOS (`pull_policy: never`) y referencia una etiqueta de versión fija de la imagen oficial `caddy`, que se descarga del registry para `linux/amd64` ([arquitecturas publicadas](https://hub.docker.com/_/caddy)).
  - `scripts/load-app-image.sh` ejecuta `docker load` sobre `images/trackerpos-amd64.tar.gz` en el VPS y verifica que la imagen de TrackerPOS esté disponible; si falta, termina con un error explícito.
  - El README indica cargar la imagen de TrackerPOS y descargar Caddy (`docker compose pull caddy`) después de extraer el paquete y antes de iniciar Compose.
  - Excluir código fuente, `.git`, dependencias, `.env` real, base de datos y datos locales.
  - El paquete conserva la estructura anterior y puede extraerse en un directorio limpio.
- Verificación: listar y extraer el archivo en un directorio temporal vacío; ejecutar el cargador para importar TrackerPOS en un Docker Engine aislado; descargar Caddy desde el registry; validar Compose e iniciar la app.

### S4 — Documentar preparación y despliegue
- Alcance: actualizar el README con el flujo de preparación de imágenes, creación del paquete, transferencia, extracción, configuración del entorno y arranque en el VPS.
- Criterios de aceptación:
  - Los pasos distinguen las acciones de la máquina de preparación de las que se ejecutan en el VPS.
  - Documentar reglas de ingreso TCP 80/443 en Hostinger y en el firewall del VPS, persistencia, configuración de host y distribución/confiabilidad de la CA interna.
  - Aclarar que el VPS no necesita el repositorio; sí requiere conectividad al registry para descargar Caddy.
- Verificación: seguir los pasos documentados usando un paquete extraído, conectividad al registry y un directorio limpio.

## Tareas

- T1 — S1 — Crear Compose para VPS y configurar Caddy TLS interno — ruta: inline — estado: parcial (Compose validado; prueba HTTPS/SAN/persistencia pendiente) — riesgo: item 5 (configuración de despliegue y red) — sin dependencias.
- T2 — S2 — Crear script de build y exportación de la imagen amd64 de TrackerPOS — ruta: inline — estado: parcial (sintaxis y flujo con Docker simulado validados; build/export real pendiente) — riesgo: item 5 (plataforma y entrega de imágenes) — sin dependencias.
- T3 — S3 — Crear script de empaquetado mínimo y cargador de TrackerPOS para el VPS — ruta: inline — estado: parcial (bundle extraído y loader simulado validados; carga en Docker Engine real y pull de Caddy pendientes) — riesgo: item 5 (paquete ejecutable en el entorno VPS) — depende de T1 y T2.
- T4 — S4 — Documentar preparación, transferencia, TLS y arranque — ruta: inline — estado: parcial (README actualizado; ejecución completa pendiente de build, pull y VPS) — depende de T1 y T3.

## Dependencias

1. T1 y T2 pueden implementarse en cualquier orden.
2. T3 depende de que existan la configuración de VPS y el archivo de imágenes exportado.
3. T4 documenta el flujo final y depende de T1 y T3.

## Riesgos y límites

- **TLS sin dominio:** la CA interna de Caddy no es confiable por defecto en navegadores/sistemas. Cada cliente debe instalar o confiar en la CA; se debe validar el SAN de la IP o usar un nombre privado resoluble.
- **Arquitectura:** el objetivo previsto es `linux/amd64`; confirmar la arquitectura efectiva del VPS con `uname -m` antes del build. Si no devuelve `x86_64`, detener la preparación y ajustar el target. Hostinger describe sus VPS con procesadores AMD EPYC, pero no especifica la arquitectura guest de cada instancia ([referencia](https://www.hostinger.com/vps-hosting)).
- **Registry:** el VPS necesita salida de red al registry para obtener Caddy en la primera instalación y al actualizarlo; solo la imagen de TrackerPOS viaja dentro del paquete.
- **Build:** la máquina de preparación necesita acceso a Docker Hub y npm registry para descargar la base Node y dependencias requeridas por el Dockerfile.
- **Red del VPS:** permitir los puertos publicados por Caddy en el firewall de Hostinger y en el firewall del sistema operativo.
- **Persistencia:** no incluir ni sobrescribir datos reales en pruebas de arranque; verificar con un directorio de datos aislado.
- **Alcance:** este plan no ejecuta builds, pulls, despliegues ni operaciones contra el VPS.

## Log

- L1 — Pedido original: "veo que la configuracion de despliege es en http sobre el puerto 3000, armemos un docker compose diferente para que:
- admita https sin dominio, con caddy
- script que Cree la imagen de docker y la exporte
- script cree un archivo comprimido con todo lo requerido para desplegar en un vps. De manera que copie ese archivo en el vps , lo descomprima y pueda levantar la aplicacion.
-Arma el plan en odd/tasks/"
- L2 — Diagnóstico: `docker-compose.yml` construye la app localmente, publica `3000:3000` y persiste SQLite en `./data`; `Dockerfile` tiene etapas deps/builder/runner. No existe aún una configuración de Caddy ni un plan de este despliegue en `odd/tasks/`.
- L3 — El plan inicial partió del supuesto de un VPS Oracle ARM64; queda descartado por la corrección registrada en L4.
- L4 — Corrección del usuario: "no es para un vps arm64, es para un vps clasico de hostinger. verifica el plan"
- L5 — Corrección del usuario: "faltaria considerar un scrip para exporar la imagen en el vps"
- L6 — Aclaración del usuario: "a eso me referia"; se refiere a cargar en el daemon Docker del VPS las imágenes del archivo exportado mediante `docker load`.
- L7 — Corrección del usuario: "Caddy, puede descargarse directamente en el vps, no es necesario exportarla"
- L8 — Pedido de ejecución: "ejecuta el plan"
- L9 — T1 evidencia: creado Compose independiente para VPS y Caddyfile con CA interna; `docker compose config --quiet` validó el archivo y `.env.example` quedó fuera de exclusiones de git. HTTPS, SAN y persistencia real quedan pendientes; no se consultó ni modificó el VPS.
- L10 — T2/T3 evidencia: `bash -n` pasó en los tres scripts; Compose valida; pruebas con Docker simulado verificaron build/export, estructura del bundle, `docker load`, rechazo de arquitectura incorrecta y fallo explícito ante etiqueta faltante. No se ejecutó build/pull real ni se inició Docker en un VPS.
- L11 — Inicio de T4: documentar el proceso desde preparación local hasta inicio HTTPS, incluyendo confianza de CA, arquitectura, puertos y conectividad al registry.
- L12 — T4 evidencia: README actualizado con comandos de preparación, transferencia, carga de TrackerPOS, pull de Caddy, arranque Compose y confianza de la CA interna. No fue posible seguirlo extremo a extremo porque requiere build/pull real y acceso al VPS.
