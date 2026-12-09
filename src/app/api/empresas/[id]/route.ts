import { prisma } from "@/lib/prisma";
import { catalogPatch, catalogDelete } from "@/lib/catalog-route";

export const PATCH = catalogPatch(prisma.empresa);
export const DELETE = catalogDelete(
  prisma.empresa,
  (id) => prisma.postulacion.count({ where: { empresaId: id } }),
);
