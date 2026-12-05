import { prisma } from "@/lib/prisma";
import { catalogPatch, catalogDelete } from "@/lib/catalog-route";

export const PATCH = catalogPatch(prisma.formatoPostulacion);
export const DELETE = catalogDelete(
  prisma.formatoPostulacion,
  (id) => prisma.postulacionFormato.count({ where: { formatoId: id } }),
);
