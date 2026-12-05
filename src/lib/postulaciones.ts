import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { PostulacionFilters, PostulacionInput } from "@/lib/validation";

export const postulacionInclude = {
  plataforma: true,
  cv: true,
  formatos: { include: { formato: true } },
} satisfies Prisma.PostulacionInclude;

export function buildPostulacionWhere(filters: PostulacionFilters): Prisma.PostulacionWhereInput {
  const where: Prisma.PostulacionWhereInput = {};

  if (filters.estado?.length) where.estado = { in: filters.estado };
  if (filters.plataformaId?.length) where.plataformaId = { in: filters.plataformaId };
  if (filters.cvId?.length) where.cvId = { in: filters.cvId };
  if (filters.moneda?.length) where.moneda = { in: filters.moneda };

  if (filters.fechaDesde || filters.fechaHasta) {
    where.fechaPostulacion = {
      ...(filters.fechaDesde ? { gte: filters.fechaDesde } : {}),
      ...(filters.fechaHasta ? { lte: filters.fechaHasta } : {}),
    };
  }

  if (filters.q) {
    where.OR = [
      { empresa: { contains: filters.q } },
      { puesto: { contains: filters.q } },
      { contacto: { contains: filters.q } },
    ];
  }

  return where;
}

function toScalarData(input: PostulacionInput) {
  return {
    plataformaId: input.plataformaId,
    estado: input.estado,
    fechaPostulacion: input.fechaPostulacion,
    empresa: input.empresa,
    puesto: input.puesto || "",
    urlAviso: input.urlAviso || null,
    cvId: input.cvId || null,
    remuneracionBruta: input.remuneracionBruta ?? null,
    moneda: input.moneda ?? null,
    contacto: input.contacto || null,
    fechaContactado: input.fechaContactado ?? null,
    observaciones: input.observaciones || null,
  };
}

export async function createPostulacion(input: PostulacionInput) {
  return prisma.postulacion.create({
    data: {
      ...toScalarData(input),
      formatos: { create: input.formatoIds.map((formatoId) => ({ formatoId })) },
    },
    include: postulacionInclude,
  });
}

export async function updatePostulacion(id: string, input: PostulacionInput) {
  return prisma.$transaction(async (tx) => {
    await tx.postulacionFormato.deleteMany({ where: { postulacionId: id } });
    return tx.postulacion.update({
      where: { id },
      data: {
        ...toScalarData(input),
        formatos: { create: input.formatoIds.map((formatoId) => ({ formatoId })) },
      },
      include: postulacionInclude,
    });
  });
}
