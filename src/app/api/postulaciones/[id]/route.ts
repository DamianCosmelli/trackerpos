import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { postulacionInputSchema } from "@/lib/validation";
import { zodErrorResponse, notFoundResponse } from "@/lib/api-helpers";
import { postulacionInclude, serializePostulacion, updatePostulacion } from "@/lib/postulaciones";
import { requireApiSession } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const { id } = await params;
  const postulacion = await prisma.postulacion.findUnique({ where: { id }, include: postulacionInclude });
  if (!postulacion) return notFoundResponse("Postulación");
  return NextResponse.json(serializePostulacion(postulacion));
}

export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const { id } = await params;
  const existing = await prisma.postulacion.findUnique({ where: { id } });
  if (!existing) return notFoundResponse("Postulación");

  const body = await request.json();
  const parsed = postulacionInputSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const updated = await updatePostulacion(id, parsed.data);
  return NextResponse.json(updated);
}

export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const { id } = await params;
  const existing = await prisma.postulacion.findUnique({ where: { id } });
  if (!existing) return notFoundResponse("Postulación");

  await prisma.postulacion.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
