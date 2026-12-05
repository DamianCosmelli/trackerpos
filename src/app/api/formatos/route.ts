import { prisma } from "@/lib/prisma";
import { catalogGet, catalogPost } from "@/lib/catalog-route";

export const GET = catalogGet(prisma.formatoPostulacion);
export const POST = catalogPost(prisma.formatoPostulacion);
