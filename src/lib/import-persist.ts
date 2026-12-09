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

async function findOrCreateEmpresa(nombre: string) {
  const existing = await prisma.empresa.findUnique({ where: { nombre } });
  return existing ?? prisma.empresa.create({ data: { nombre } });
}

async function findOrCreateEstado(nombre: string) {
  const existing = await prisma.estado.findFirst({
    where: { OR: [{ nombre }, { codigo: nombre }] },
  });
  if (existing) return existing;
  const codigo = `ESTADO_${nombre.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").toUpperCase()}`;
  return prisma.estado.create({ data: { nombre, codigo } });
}

async function findOrCreateMoneda(nombre: string) {
  const normalized = nombre.trim();
  if (!normalized) return null;
  const text = normalized.toLowerCase().replace(/\./g, "");
  const codigo = text === "usd" || text.startsWith("dolar") || text.startsWith("dólar")
    ? "USD"
    : text === "eur" || text.startsWith("euro")
      ? "EUR"
      : text === "ars" || text.startsWith("peso")
        ? "ARS"
        : `MONEDA_${normalized.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").toUpperCase()}`;
  const existing = await prisma.moneda.findFirst({
    where: { OR: [{ nombre: normalized }, { codigo }] },
  });
  if (existing) return existing;
  return prisma.moneda.create({ data: { nombre: normalized, codigo } });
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
      const empresa = await findOrCreateEmpresa(row.empresa);
      const estado = await findOrCreateEstado(row.estado);
      const moneda = await findOrCreateMoneda(row.moneda ?? "");

      await createPostulacion({
        plataformaId: plataforma.id,
        estado: estado.codigo,
        fechaPostulacion: row.fechaPostulacion,
        empresaId: empresa.id,
        puesto: row.puesto,
        urlAviso: row.urlAviso ?? undefined,
        cvId: cv?.id ?? null,
        formatoIds: formatos.map((f) => f.id),
        remuneracionBruta: row.remuneracionBruta ?? undefined,
        moneda: moneda?.codigo ?? null,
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
