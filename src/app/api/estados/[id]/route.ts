import { prisma } from "@/lib/prisma";
import { catalogPatch, catalogDelete } from "@/lib/catalog-route";

export const PATCH = catalogPatch(prisma.estado);
export const DELETE = catalogDelete(
  prisma.estado,
  (id) => prisma.postulacion.count({ where: { estadoId: id } }),
);
