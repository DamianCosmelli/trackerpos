-- CreateTable
CREATE TABLE "Plataforma" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nombre" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Cv" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nombre" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "FormatoPostulacion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nombre" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Postulacion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "plataformaId" TEXT NOT NULL,
    "estado" TEXT NOT NULL,
    "fechaPostulacion" DATETIME NOT NULL,
    "empresa" TEXT NOT NULL,
    "puesto" TEXT NOT NULL,
    "urlAviso" TEXT,
    "cvId" TEXT,
    "remuneracionBruta" REAL,
    "moneda" TEXT,
    "contacto" TEXT,
    "fechaContactado" DATETIME,
    "observaciones" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Postulacion_plataformaId_fkey" FOREIGN KEY ("plataformaId") REFERENCES "Plataforma" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Postulacion_cvId_fkey" FOREIGN KEY ("cvId") REFERENCES "Cv" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PostulacionFormato" (
    "postulacionId" TEXT NOT NULL,
    "formatoId" TEXT NOT NULL,

    PRIMARY KEY ("postulacionId", "formatoId"),
    CONSTRAINT "PostulacionFormato_postulacionId_fkey" FOREIGN KEY ("postulacionId") REFERENCES "Postulacion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PostulacionFormato_formatoId_fkey" FOREIGN KEY ("formatoId") REFERENCES "FormatoPostulacion" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Perfil" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "linkedinUrl" TEXT,
    "portfolioUrl" TEXT
);

-- CreateIndex
CREATE UNIQUE INDEX "Plataforma_nombre_key" ON "Plataforma"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "Cv_nombre_key" ON "Cv"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "FormatoPostulacion_nombre_key" ON "FormatoPostulacion"("nombre");
