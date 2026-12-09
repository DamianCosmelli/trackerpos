import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { PostulacionFilters, PostulacionInput } from "@/lib/validation";
import type { Estado, Moneda } from "@/lib/types";

export const postulacionInclude = {
  plataforma: true,
  empresa: true,
  estado: true,
  moneda: true,
  cv: true,
  formatos: { include: { formato: true } },
} satisfies Prisma.PostulacionInclude;

export function buildPostulacionWhere(filters: PostulacionFilters): Prisma.PostulacionWhereInput {
  const where: Prisma.PostulacionWhereInput = {};

  if (filters.estado?.length) where.estado = { codigo: { in: filters.estado } };
  if (filters.plataformaId?.length) where.plataformaId = { in: filters.plataformaId };
  if (filters.cvId?.length) where.cvId = { in: filters.cvId };
  if (filters.moneda?.length) where.moneda = { codigo: { in: filters.moneda } };

  if (filters.fechaDesde || filters.fechaHasta) {
    where.fechaPostulacion = {
      ...(filters.fechaDesde ? { gte: filters.fechaDesde } : {}),
      ...(filters.fechaHasta ? { lte: filters.fechaHasta } : {}),
    };
  }

  if (filters.q) {
    where.OR = [
      { empresa: { nombre: { contains: filters.q } } },
      { puesto: { contains: filters.q } },
      { contacto: { contains: filters.q } },
    ];
  }

  return where;
}

interface SerializablePostulacion {
  estado: { codigo: string };
  estadoId: string;
  empresa: { nombre: string };
  empresaId: string;
  moneda: { codigo: string } | null;
  monedaId: string | null;
}

export function serializePostulacion<T extends SerializablePostulacion>(postulacion: T) {
  const rest = { ...postulacion };
  Reflect.deleteProperty(rest, "estado");
  Reflect.deleteProperty(rest, "empresa");
  Reflect.deleteProperty(rest, "moneda");
  return {
    ...rest,
    estadoId: postulacion.estadoId,
    estado: postulacion.estado.codigo as Estado,
    empresaId: postulacion.empresaId,
    empresa: postulacion.empresa.nombre,
    monedaId: postulacion.monedaId,
    moneda: postulacion.moneda?.codigo as Moneda | null ?? null,
  };
}

async function toScalarData(input: PostulacionInput) {
  const [estado, empresa, moneda] = await Promise.all([
    prisma.estado.findUniqueOrThrow({ where: { codigo: input.estado } }),
    prisma.empresa.findUnique({ where: { id: input.empresaId } }),
    input.moneda ? prisma.moneda.findUnique({ where: { codigo: input.moneda } }) : Promise.resolve(null),
  ]);
  if (!empresa) throw new Error("La empresa seleccionada ya no existe");
  if (!moneda && input.moneda) throw new Error("La moneda seleccionada ya no existe");

  return {
    plataformaId: input.plataformaId,
    estadoId: estado.id,
    fechaPostulacion: input.fechaPostulacion,
    empresaId: empresa.id,
    puesto: input.puesto || "",
    urlAviso: input.urlAviso || null,
    cvId: input.cvId || null,
    remuneracionBruta: input.remuneracionBruta ?? null,
    monedaId: moneda?.id ?? null,
    contacto: input.contacto || null,
    fechaContactado: input.fechaContactado ?? null,
    observaciones: input.observaciones || null,
  };
}

export async function createPostulacion(input: PostulacionInput) {
  const created = await prisma.postulacion.create({
    data: {
      ...(await toScalarData(input)),
      formatos: { create: input.formatoIds.map((formatoId) => ({ formatoId })) },
    },
    include: postulacionInclude,
  });
  return serializePostulacion(created);
}

export async function updatePostulacion(id: string, input: PostulacionInput) {
  return prisma.$transaction(async (tx) => {
    await tx.postulacionFormato.deleteMany({ where: { postulacionId: id } });
    const scalar = await toScalarData(input);
    const updated = await tx.postulacion.update({
      where: { id },
      data: {
        ...scalar,
        formatos: { create: input.formatoIds.map((formatoId) => ({ formatoId })) },
      },
      include: postulacionInclude,
    });
    return serializePostulacion(updated);
  });
}
