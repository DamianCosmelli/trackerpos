import { prisma } from "@/lib/prisma";
import { catalogPatch, catalogDelete } from "@/lib/catalog-route";

export const PATCH = catalogPatch(prisma.cv);
export const DELETE = catalogDelete(prisma.cv, (id) => prisma.postulacion.count({ where: { cvId: id } }));
