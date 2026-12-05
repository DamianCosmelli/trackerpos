-- CreateTable
CREATE TABLE "Empresa" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nombre" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Estado" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Moneda" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Seed catalog values while preserving the public codes.
INSERT INTO "Estado" ("id", "codigo", "nombre") VALUES
  ('estado-enviado', 'ENVIADO', 'Enviado'),
  ('estado-en-curso', 'EN_CURSO', 'En Curso'),
  ('estado-rechazado', 'RECHAZADO', 'Rechazado'),
  ('estado-standby', 'STANDBY', 'StandBy');

INSERT INTO "Moneda" ("id", "codigo", "nombre") VALUES
  ('moneda-ars', 'ARS', 'Pesos Arg.'),
  ('moneda-usd', 'USD', 'Dólares'),
  ('moneda-eur', 'EUR', 'Euros');

-- Backfill one unique Empresa record per existing text value.
INSERT INTO "Empresa" ("id", "nombre")
SELECT 'empresa-' || substr(hex(randomblob(16)), 1, 32), "empresa"
FROM "Postulacion"
GROUP BY "empresa";

-- Create the new table shape, then copy every existing postulation.
CREATE TABLE "new_Postulacion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "plataformaId" TEXT NOT NULL,
    "estadoId" TEXT NOT NULL,
    "fechaPostulacion" DATETIME NOT NULL,
    "empresaId" TEXT NOT NULL,
    "puesto" TEXT NOT NULL,
    "urlAviso" TEXT,
    "cvId" TEXT,
    "remuneracionBruta" REAL,
    "monedaId" TEXT,
    "contacto" TEXT,
    "fechaContactado" DATETIME,
    "observaciones" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Postulacion_plataformaId_fkey" FOREIGN KEY ("plataformaId") REFERENCES "Plataforma" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Postulacion_estadoId_fkey" FOREIGN KEY ("estadoId") REFERENCES "Estado" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Postulacion_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Postulacion_cvId_fkey" FOREIGN KEY ("cvId") REFERENCES "Cv" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Postulacion_monedaId_fkey" FOREIGN KEY ("monedaId") REFERENCES "Moneda" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

INSERT INTO "new_Postulacion" (
    "id", "plataformaId", "estadoId", "fechaPostulacion", "empresaId",
    "puesto", "urlAviso", "cvId", "remuneracionBruta", "monedaId",
    "contacto", "fechaContactado", "observaciones", "createdAt", "updatedAt"
)
SELECT
    p."id",
    p."plataformaId",
    'estado-' || lower(replace(p."estado", '_', '-')),
    p."fechaPostulacion",
    e."id",
    p."puesto",
    p."urlAviso",
    p."cvId",
    p."remuneracionBruta",
    CASE p."moneda"
        WHEN 'ARS' THEN 'moneda-ars'
        WHEN 'USD' THEN 'moneda-usd'
        WHEN 'EUR' THEN 'moneda-eur'
        ELSE NULL
    END,
    p."contacto",
    p."fechaContactado",
    p."observaciones",
    p."createdAt",
    p."updatedAt"
FROM "Postulacion" p
JOIN "Empresa" e ON e."nombre" = p."empresa";

-- Preserve many-to-many format relations across the table recreation.
CREATE TEMPORARY TABLE "_formatos_backup" (
    "postulacionId" TEXT NOT NULL,
    "formatoId" TEXT NOT NULL
);
INSERT INTO "_formatos_backup" ("postulacionId", "formatoId")
SELECT "postulacionId", "formatoId" FROM "PostulacionFormato";

DROP TABLE "Postulacion";
ALTER TABLE "new_Postulacion" RENAME TO "Postulacion";
INSERT OR IGNORE INTO "PostulacionFormato" ("postulacionId", "formatoId")
SELECT "postulacionId", "formatoId" FROM "_formatos_backup";
DROP TABLE "_formatos_backup";

-- CreateIndex
CREATE UNIQUE INDEX "Empresa_nombre_key" ON "Empresa"("nombre");
CREATE UNIQUE INDEX "Estado_codigo_key" ON "Estado"("codigo");
CREATE UNIQUE INDEX "Estado_nombre_key" ON "Estado"("nombre");
CREATE UNIQUE INDEX "Moneda_codigo_key" ON "Moneda"("codigo");
CREATE UNIQUE INDEX "Moneda_nombre_key" ON "Moneda"("nombre");
