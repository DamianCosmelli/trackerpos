import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { estadoValues } from "@/lib/validation";
import { postulacionInclude } from "@/lib/postulaciones";
import { zodErrorResponse, notFoundResponse } from "@/lib/api-helpers";
import { requireApiSession } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

const estadoInputSchema = z.object({ estado: z.enum(estadoValues) });

export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const { id } = await params;
  const existing = await prisma.postulacion.findUnique({ where: { id } });
  if (!existing) return notFoundResponse("Postulación");

  const body = await request.json().catch(() => null);
  const parsed = estadoInputSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const updated = await prisma.postulacion.update({
    where: { id },
    data: { estado: parsed.data.estado },
    include: postulacionInclude,
  });

  return NextResponse.json(updated);
}
