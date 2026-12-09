import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { perfilInputSchema } from "@/lib/validation";
import { zodErrorResponse } from "@/lib/api-helpers";
import { requireApiSession } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const perfil = await prisma.perfil.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  return NextResponse.json(perfil);
}

export async function PUT(request: Request) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const body = await request.json();
  const parsed = perfilInputSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const { linkedinUrl, portfolioUrl } = parsed.data;
  const perfil = await prisma.perfil.upsert({
    where: { id: 1 },
    update: { linkedinUrl: linkedinUrl || null, portfolioUrl: portfolioUrl || null },
    create: { id: 1, linkedinUrl: linkedinUrl || null, portfolioUrl: portfolioUrl || null },
  });
  return NextResponse.json(perfil);
}
