import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "tracker_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface SessionPayload {
  userId: string;
  sessionVersion: number;
  expiresAt: number;
}

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET no está configurada (mínimo 16 caracteres)");
  }
  return secret;
}

function sign(body: string): string {
  return createHmac("sha256", getSecret()).update(body).digest("base64url");
}

/** Serialize and sign a session payload: <base64url(json)>.<base64url(hmac)>. */
export function signSession(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${sign(body)}`;
}

/** Verify signature and expiration. Returns null for any malformed or invalid token. */
export function verifySessionToken(token: string | null | undefined): SessionPayload | null {
  if (!token) return null;

  const [body, signature, ...rest] = token.split(".");
  if (!body || !signature || rest.length > 0) return null;

  let expected: string;
  try {
    expected = sign(body);
  } catch {
    return null;
  }

  const providedBuffer = Buffer.from(signature, "base64url");
  const expectedBuffer = Buffer.from(expected, "base64url");
  if (
    providedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(providedBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Partial<SessionPayload>;
    if (
      typeof parsed.userId !== "string" ||
      typeof parsed.sessionVersion !== "number" ||
      typeof parsed.expiresAt !== "number"
    ) {
      return null;
    }
    if (parsed.expiresAt <= Date.now()) return null;
    return {
      userId: parsed.userId,
      sessionVersion: parsed.sessionVersion,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

export function buildSessionPayload(userId: string, sessionVersion: number): SessionPayload {
  return {
    userId,
    sessionVersion,
    expiresAt: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
}
