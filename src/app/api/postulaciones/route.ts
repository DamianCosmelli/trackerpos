import { NextResponse } from "next/server";
import { postulacionFiltersSchema, postulacionInputSchema } from "@/lib/validation";
import { zodErrorResponse } from "@/lib/api-helpers";
import { buildPostulacionWhere, createPostulacion, postulacionInclude, serializePostulacion } from "@/lib/postulaciones";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";

function parseFilters(searchParams: URLSearchParams) {
  return postulacionFiltersSchema.safeParse({
    estado: searchParams.getAll("estado"),
    plataformaId: searchParams.getAll("plataformaId"),
    cvId: searchParams.getAll("cvId"),
    moneda: searchParams.getAll("moneda"),
    q: searchParams.get("q") ?? undefined,
    fechaDesde: searchParams.get("fechaDesde") ?? undefined,
    fechaHasta: searchParams.get("fechaHasta") ?? undefined,
  });
}

export async function GET(request: Request) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const { searchParams } = new URL(request.url);
  const parsed = parseFilters(searchParams);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const postulaciones = await prisma.postulacion.findMany({
    where: buildPostulacionWhere(parsed.data),
    include: postulacionInclude,
    orderBy: { fechaPostulacion: "desc" },
  });
  return NextResponse.json(postulaciones.map(serializePostulacion));
}

export async function POST(request: Request) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const body = await request.json();
  const parsed = postulacionInputSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const created = await createPostulacion(parsed.data);
  return NextResponse.json(created, { status: 201 });
}
