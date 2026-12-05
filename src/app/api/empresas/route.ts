import { prisma } from "@/lib/prisma";
import { catalogGet, catalogPost } from "@/lib/catalog-route";

export const GET = catalogGet(prisma.empresa);
export const POST = catalogPost(prisma.empresa);
