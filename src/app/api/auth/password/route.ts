import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/password";
import { buildSessionCookie, requireApiSession } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/validation";
import { zodErrorResponse } from "@/lib/api-helpers";

export async function PUT(request: Request) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const user = await prisma.usuario.findUnique({ where: { id: auth.user.id } });
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  if (!verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
    return NextResponse.json({ error: "La contraseña actual es incorrecta" }, { status: 400 });
  }

  const updated = await prisma.usuario.update({
    where: { id: user.id },
    data: {
      passwordHash: hashPassword(parsed.data.newPassword),
      sessionVersion: { increment: 1 },
    },
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(buildSessionCookie(updated.id, updated.sessionVersion));
  return response;
}
