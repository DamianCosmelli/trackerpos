import { prisma } from "@/lib/prisma";
import { catalogPatch, catalogDelete } from "@/lib/catalog-route";

export const PATCH = catalogPatch(prisma.moneda);
export const DELETE = catalogDelete(
  prisma.moneda,
  (id) => prisma.postulacion.count({ where: { monedaId: id } }),
);
