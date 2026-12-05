import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { catalogGet } from "@/lib/catalog-route";
import { catalogoNombreSchema } from "@/lib/validation";
import { zodErrorResponse } from "@/lib/api-helpers";
import { requireApiSession } from "@/lib/auth";

export const GET = catalogGet(prisma.estado);

export async function POST(request: Request) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;
  const body = await request.json();
  const parsed = catalogoNombreSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);
  const codigo = `ESTADO_${parsed.data.nombre.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").toUpperCase()}`;
  try {
    const created = await prisma.estado.create({ data: { nombre: parsed.data.nombre, codigo } });
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: "No se pudo crear el estado" }, { status: 409 });
  }
}
