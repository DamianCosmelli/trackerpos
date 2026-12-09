import { prisma } from "@/lib/prisma";
import { catalogPatch, catalogDelete } from "@/lib/catalog-route";

export const PATCH = catalogPatch(prisma.plataforma);
export const DELETE = catalogDelete(
  prisma.plataforma,
  (id) => prisma.postulacion.count({ where: { plataformaId: id } }),
);
