# Plan de actualización de postulaciones y administración

Objetivo: convertir los cambios de `odd/tasks/Updates.md` en una implementación por fases, preservando datos existentes y verificando la compatibilidad con importación/exportación.
Rama de trabajo: `feat/updates`, creada desde `feat/mejoras`.
Stack: Next.js 16 App Router, React 19, Prisma 7, SQLite, Base UI, exceljs.
Verificación: `npm run lint`, `npm run build`, copia restaurable de SQLite y prueba funcional en navegador real.

## Specs

- S1: El campo **Empresa** de una postulación se comporta como **CV Enviado**: permite buscar/seleccionar una empresa existente y crear una empresa nueva desde el formulario. Una empresa creada puede reutilizarse en otras postulaciones.
- S2: Empresa queda persistida como catálogo relacional, no como texto libre aislado. El alta/edición/importación/exportación usan el mismo catálogo.
- S3: El menú de **Administración** muestra tres solapas:
  - **Importar/Exportar**: contiene importar desde Excel y exportar a Excel.
  - **Backup**: contiene descargar backup y restaurar backup.
  - **Administrar listas**: contiene CRUD de Plataforma, Empresa, CV Enviado, Formato de Postulación, Estado y Moneda.
- S4: En cada lista administrable se puede crear, modificar y eliminar registros. Los cambios son visibles inmediatamente en formularios, filtros y estadísticas donde corresponda.
- S5: Las operaciones de administración siguen protegidas por la sesión existente; cada API CRUD responde 401 cuando no hay sesión.
- S6: Plataforma, CV Enviado, Formato de Postulación, Estado y Moneda siguen disponibles en altas, edición, filtros, importación, exportación y estadísticas.
- S7: Los valores existentes de Estado y Moneda se migran sin cambios semánticos ni pérdida de datos.
- S8: Importación y exportación continúan usando nombres legibles (Estado y Moneda), no ids técnicos.
- S9: Una eliminación no puede dejar registros huérfanos ni romper relaciones existentes. Se propone bloquear el borrado de registros referenciados y permitir eliminar registros sin uso; la UI debe informar esta restricción.
- S10: Una eliminación de Empresa en uso, Estado en uso, Plataforma en uso, CV en uso, Moneda en uso o Formato en uso no produce borrado parcial ni cambio silencioso de postulaciones.
- S11: Los datos existentes se preservan durante migraciones e importaciones. La restauración de backup mantiene el comportamiento actual documentado.

## Diagnóstico de código actual

- **Empresa** hoy es un `String` obligatorio dentro de `Postulacion` (`prisma/schema.prisma`) y se ingresa con un `Input` libre (`postulacion-form-dialog.tsx`). No existe modelo ni ruta `/api/empresas`.
- **CV Enviado** ya usa catálogo `Cv` y el componente `CreatableCombobox`, que permite búsqueda, selección y creación al vuelo.
- **Plataforma** y **Formato de Postulación** ya usan catálogos relacionales y combobox creatables.
- **Estado** y **Moneda** siguen implementados como enums Prisma. Las opciones están duplicadas en `labels.ts` y no tienen registro en base ni API CRUD.
- `/admin` ya contiene importar/exportar/backup/restore en un layout de tarjetas. No tiene solapas ni sección para catálogos.
- La utilidad `catalog-route.ts` solo implementa `GET` y `POST`; falta modificar/eliminar catálogos.
- No existen rutas `/api/estados`, `/api/monedas` ni `/api/empresas`.
- Importación y exportación leen valores string y enums existentes; cualquier cambio de modelo debe actualizar el persistidor y el exportador.
- El proyecto no tiene `npm test` ni Vitest configurado; las verificaciones existentes son lint, build y navegador real.

## Fases y tareas

### Fase 1 — Modelo de datos y migración segura (S1,S2,S7,S11)

- **T1.1 Catálogo Empresa** — S1,S2
  - Agregar modelo `Empresa` con `id`, `nombre` único y relación desde `Postulacion`.
  - Migrar los valores existentes distintos de `empresa` a registros únicos, reasignar cada postulación y reemplazar el campo string por `empresaId`.
  - Agregar/actualizar seed si corresponde.
  - Conservar una copia de seguridad SQLite antes de aplicar migración; verificar conteos antes y después.

- **T1.2 Catálogos Estado y Moneda** — S7,S11
  - Reemplazar los enums de Estado y Moneda por tablas Prisma relacionales o una representación equivalente respaldada por DB.
  - Sembrar los valores actuales:
    - Estado: `ENVIADO`, `EN_CURSO`, `RECHAZADO`, `STANDBY`.
    - Moneda: `ARS`, `USD`, `EUR`.
  - Migrar relaciones existentes sin traducir ni renombrar valores.
  - Mantener compatibilidad de payloads de API/export/import con los códigos actuales.

- **T1.3 Compatibilidad de importación y exportación** — S2,S6,S7,S8
  - Resolver Empresa por nombre único al importar, reutilizando o creando el catálogo.
  - Resolver Estado y Moneda por código/nombre legible y persistir la relación/valor migrado.
  - Mantener exportación con columnas existentes y valores humanos; exportado debe ser releíble por importación.

### Fase 2 — CRUD reutilizable de listas (S4,S5,S9,S10)

- **T2.1 API CRUD genérica protegida**
  - Extender el patrón existente de catálogos con `GET`, `POST`, `PATCH /[id]` y `DELETE /[id]`.
  - Aplicar sesión obligatoria en todas las operaciones.
  - Validar nombre no vacío, longitud máxima y unicidad case-insensitive según SQLite.
  - En modificación/eliminación devolver errores explícitos para duplicados y registros en uso.

- **T2.2 Rutas para las seis listas**
  - Exponer Empresa, Plataforma, CV Enviado, Formato de Postulación, Estado y Moneda.
  - Reutilizar el mismo contrato para evitar payloads distintos entre listas.

- **T2.3 Reglas de eliminación**
  - Implementar borrado restringido: si el registro está referenciado, responder 409 y no mutar datos.
  - Permitir modificación sin romper referencias existentes.
  - Para catálogos con unión muchos-a-muchos (Formato), considerar la relación como referencia y bloquear.

- **T2.4 UI reutilizable de administración**
  - Crear una grilla/lista editable común con alta, edición inline o modal, eliminación y confirmación.
  - Mostrar estados de carga, éxito, error, duplicado y registro en uso.
  - Actualizar inmediatamente el combo o lista correspondiente después de mutaciones.

### Fase 3 — UI Empresa y navegación de administración (S1,S3,S4,S6)

- **T3.1 Campo Empresa creatable**
  - Reemplazar el `Input` por `CreatableCombobox`, siguiendo el patrón de Plataforma/CV.
  - Cargar empresas al abrir el formulario y crear una empresa nueva al vuelo.
  - Mantener el detalle, tabla y filtros consistentes con la nueva relación.

- **T3.2 Solapas de `/admin`**
  - Dividir la sesión en: `Importar/Exportar`, `Backup`, `Administrar listas`.
  - Mantener los endpoints, importador y restore actuales sin cambiar su comportamiento.
  - Mantener el link de Administración y activar la pestaña correcta según navegación.

- **T3.3 CRUD visible en Administración**
  - Renderizar las seis listas dentro de **Administrar listas**.
  - Las opciones disponibles en formularios, filtros y selección de Estado/Moneda deben provenir de las listas administradas.
  - CV Enviado y Empresa quedan editables sin afectar postulaciones existentes.

### Fase 4 — Integración y verificación (S2,S4,S6,S8,S9,S10,S11)

- **T4.1 Verificación de persistencia**
  - Alta manual con Empresa existente y Empresa nueva.
  - Edición de nombres de catálogo y confirmación de que las postulaciones referenciadas muestran el nuevo nombre.
  - Eliminación de registro libre → éxito.
  - Eliminación de registro referido → 409 y datos sin cambios.
  - Cambio de Estado desde listado y filtros después de modificar catálogos.

- **T4.2 Round-trip Excel**
  - Exportar datos reales, restaurar/modificar una copia y reimportar el export sin errores inesperados.
  - Confirmar Empresa, CV, Plataforma, Estado, Moneda y formatos multi-seleccionados.

- **T4.3 Backup/restore**
  - Descargar backup, cambiar datos, restaurar y confirmar que las seis listas y las postulaciones vuelven al estado original.

- **T4.4 Verificación técnica**
  - `npm run lint`.
  - `npm run build`.
  - Prueba en navegador desktop y mobile de las tres solapas y de los seis catálogos.
  - Revisión independiente obligatoria por tratarse de migración de datos y riesgo de pérdida de registros.

## Dependencias y orden

1. T1.1/T1.2 primero: ambos son cambios de persistencia y necesitan migración controlada.
2. T1.3 después de las migraciones.
3. T2.1/T2.2/T2.3 pueden realizarse una vez cerrada la estructura Prisma.
4. T3.1/T3.2/T3.3 dependen de las APIs y migraciones correspondientes.
5. T4.1-T4.4 cierran la implementación.

## Decisiones propuestas

- **D1 — Borrado restringido**: se recomienda bloquear registros referenciados y permitir borrado solo sin uso. Evita pérdida silenciosa y huérfanos. La UI debe indicar que se debe reasignar primero.
- **D2 — Estado y Moneda como catálogos**: se recomienda reemplazar enums por entidades administrables para cumplir el CRUD y conservar los códigos actuales como nombre único.
- **D3 — Compatibilidad de import/export**: nombres/códigos legibles continúan siendo la interfaz externa; IDs nunca se exponen en archivos.
- **D4 — Empresa relacional**: es la opción coherente con “comportamiento tipo CV Enviado” y evita nombres duplicados o variantes.
- **D5 — Verificación**: no se agregan nuevas dependencias de test en esta fase. Se usa lint/build, backup restaurable y navegador real; si se incorpora Vitest, cubrir como mínimo migración de datos, CRUD, restricciones de borrado y round-trip Excel.

## Riesgos

- **R1 — Migración de datos (alto)**: convertir Empresa y enums puede perder postulaciones si la migración no usa una copia segura y backfill verificable.
- **R2 — Contratos existentes (alto)**: API, filtros, import/export y estadísticas consumen los tipos actuales. Todos deben migrarse juntos para evitar payload inválido.
- **R3 — Eliminaciones (alto)**: una eliminación sin regla clara puede dejar relaciones rotas o borrar datos históricos.
- **R4 — Migración de Estado/Moneda (alto)**: preservar códigos y labels es imprescindible para no modificar filtros o gráficos.
- **R5 — Entorno/restore (medio)**: el reemplazo de esquema debe ser compatible con Docker, volumen SQLite y backups existentes.

## Entrega

- Commit de modelo/migración y compatibilidad.
- Commit de APIs CRUD y UI reusable.
- Commit de campo Empresa y solapas de Administración.
- Commit final de ajustes y documentación solo después de verificación observada.

## Log

- L1: Pedido original — "los cambios a realizar en modelo y tabla de postulaciones: Campo Empresa. Que se comporte como CV Enviado, permitiendo la creacion de nombre si no existe y sino seleccion del downbox. Menu Administracion Crear tres solapas: Importar/Exporar: Mover alli todo lo referido a importacion y exportacion de excel. Backup: Mover alli la descrga y restore de backups. Administrar listas: CRUD para poder administrar las listas CV Enviado, Plataforma, Empresa, Formato Postulacion, Estado y Moneda. Debe permitir eliminar o modificar los registros."
- L2: Verificación realizada contra el repositorio: `/admin` ya contiene las operaciones de import/export/backup/restore en tarjetas, pero no tiene solapas ni CRUD de listas. Empresa es texto libre; CV/Plataforma/Formato usan catálogos creatables; Estado/Moneda son enums. No existe Vitest configurado. El plan separa migración de datos, API/UI reusable, integración de Empresa y verificación.
- L3: Ejecución autorizada por el usuario. Rama de trabajo definida como `feat/updates` desde `feat/mejoras`. Inicio por migración/control de datos antes de modificar contratos e interfaces.
- L4: Implementación completada en `feat/updates`: migración relacional aplicada con 4 postulaciones preservadas; Empresa, Estado y Moneda migrados a catálogos; CRUD protegido agregado para las seis listas; `/admin` dividido en tres solapas; import/export/restore actualizados para catálogos dinámicos y eliminaciones protegidas. Verificación: `npm run lint` OK, `npm run build` OK, `npx prisma migrate status` indica schema actualizado y conteos finales {postulaciones:4, empresas:4, estados:4, monedas:3, formatos:4}. Revisión independiente inicial encontró cinco bloqueadores de migración/round-trip/restore/inline; el lote correctivo los cerró y el recheck final aprobó el round-trip Excel.
- L5: Mejora de UX en Administración → Administrar listas: reemplazo de `window.confirm` por un `Dialog` de confirmación reutilizado por las seis listas. El modal muestra el nombre a eliminar, permite cancelar, bloquea acciones mientras elimina y conserva el feedback 409 del backend para registros en uso. Verificación: `npm run lint` y `npm run build` OK.
