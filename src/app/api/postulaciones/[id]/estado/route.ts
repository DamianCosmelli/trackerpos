import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { postulacionInclude, serializePostulacion } from "@/lib/postulaciones";
import { zodErrorResponse, notFoundResponse } from "@/lib/api-helpers";
import { requireApiSession } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

const estadoInputSchema = z.object({ estado: z.string().min(1) });

export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const { id } = await params;
  const existing = await prisma.postulacion.findUnique({ where: { id } });
  if (!existing) return notFoundResponse("Postulación");

  const body = await request.json().catch(() => null);
  const parsed = estadoInputSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const estado = await prisma.estado.findFirst({
    where: { OR: [{ codigo: parsed.data.estado }, { nombre: parsed.data.estado }] },
  });
  if (!estado) return NextResponse.json({ error: "Estado no encontrado" }, { status: 404 });
  const updated = await prisma.postulacion.update({
    where: { id },
    data: { estadoId: estado.id },
    include: postulacionInclude,
  });

  return NextResponse.json(serializePostulacion(updated));
}
