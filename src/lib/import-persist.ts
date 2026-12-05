import { prisma } from "@/lib/prisma";
import { createPostulacion } from "@/lib/postulaciones";
import type { ImportRowError, ParsedPostulacionRow } from "@/lib/excel-import";

async function findOrCreatePlataforma(nombre: string) {
  const existing = await prisma.plataforma.findUnique({ where: { nombre } });
  return existing ?? prisma.plataforma.create({ data: { nombre } });
}

async function findOrCreateCv(nombre: string) {
  const existing = await prisma.cv.findUnique({ where: { nombre } });
  return existing ?? prisma.cv.create({ data: { nombre } });
}

async function findOrCreateFormato(nombre: string) {
  const existing = await prisma.formatoPostulacion.findUnique({ where: { nombre } });
  return existing ?? prisma.formatoPostulacion.create({ data: { nombre } });
}

export interface PersistResult {
  importados: number;
  errores: ImportRowError[];
}

export async function persistParsedRows(rows: ParsedPostulacionRow[]): Promise<PersistResult> {
  const errores: ImportRowError[] = [];
  let importados = 0;

  for (const row of rows) {
    try {
      const plataforma = await findOrCreatePlataforma(row.plataformaNombre);
      const cv = row.cvNombre ? await findOrCreateCv(row.cvNombre) : null;
      const formatos = await Promise.all(row.formatoNombres.map((nombre) => findOrCreateFormato(nombre)));

      await createPostulacion({
        plataformaId: plataforma.id,
        estado: row.estado,
        fechaPostulacion: row.fechaPostulacion,
        empresa: row.empresa,
        puesto: row.puesto,
        urlAviso: row.urlAviso ?? undefined,
        cvId: cv?.id ?? null,
        formatoIds: formatos.map((f) => f.id),
        remuneracionBruta: row.remuneracionBruta ?? undefined,
        moneda: row.moneda,
        contacto: undefined,
        fechaContactado: row.fechaContactado ?? undefined,
        observaciones: row.observaciones ?? undefined,
      });
      importados++;
    } catch (error) {
      errores.push({ fila: row.fila, motivo: error instanceof Error ? error.message : "Error desconocido" });
    }
  }

  return { importados, errores };
}
