import { prisma } from "@/lib/prisma";
import { catalogGet, catalogPost } from "@/lib/catalog-route";

export const GET = catalogGet(prisma.cv);
export const POST = catalogPost(prisma.cv);
