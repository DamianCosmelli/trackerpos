import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { buildSessionCookie } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { zodErrorResponse } from "@/lib/api-helpers";

const FAILED_LOGIN_DELAY_MS = 300;

/**
 * Fixed scrypt hash of a throwaway password. Verifying against it when the user
 * does not exist keeps the response time independent of username existence.
 */
const DUMMY_PASSWORD_HASH =
  "scrypt$e81a57912a04d65345a81a0a00ef411f$e17bdde97d6190189a809bf3566c07e558abdc771eaba9c5bb9ee71d6262b57c3b0eef2d3a05e81d20148c683017f30c12c6725c5f5561b6c2dfbdb5377db376";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return zodErrorResponse(parsed.error);

  const user = await prisma.usuario.findUnique({ where: { username: parsed.data.username } });
  const valid = verifyPassword(parsed.data.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);

  if (!user || !valid) {
    await new Promise((resolve) => setTimeout(resolve, FAILED_LOGIN_DELAY_MS));
    return NextResponse.json({ error: "Usuario o contraseña incorrectos" }, { status: 401 });
  }

  const response = NextResponse.json({ username: user.username });
  response.cookies.set(buildSessionCookie(user.id, user.sessionVersion));
  return response;
}
