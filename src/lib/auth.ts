import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  buildSessionPayload,
  signSession,
  verifySessionToken,
} from "@/lib/session";

export interface SessionUser {
  id: string;
  username: string;
  sessionVersion: number;
}

export interface SessionCookieOptions {
  name: string;
  value: string;
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: string;
  maxAge: number;
}

/** Build the httpOnly session cookie for a user. */
export function buildSessionCookie(userId: string, sessionVersion: number): SessionCookieOptions {
  return {
    name: SESSION_COOKIE,
    value: signSession(buildSessionPayload(userId, sessionVersion)),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

/** Resolve a user from a raw session token, validating signature and session version. */
export async function getUserFromToken(token: string | null | undefined): Promise<SessionUser | null> {
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.usuario.findUnique({
    where: { id: payload.userId },
    select: { id: true, username: true, sessionVersion: true },
  });
  if (!user || user.sessionVersion !== payload.sessionVersion) return null;
  return user;
}

/** Current session user for server components and route handlers. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  return getUserFromToken(store.get(SESSION_COOKIE)?.value);
}

export type ApiAuth = { user: SessionUser; response?: never } | { user?: never; response: NextResponse };

/** Guard for route handlers: returns the user or a 401 response. */
export async function requireApiSession(): Promise<ApiAuth> {
  const user = await getSessionUser();
  if (!user) {
    return { response: NextResponse.json({ error: "No autorizado" }, { status: 401 }) };
  }
  return { user };
}

/** Cookie that clears the session. */
export function clearSessionCookie() {
  return {
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}
