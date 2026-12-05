import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function zodErrorResponse(error: ZodError) {
  return NextResponse.json(
    { error: "Datos inválidos", issues: error.issues.map((i) => ({ path: i.path, message: i.message })) },
    { status: 400 },
  );
}

export function notFoundResponse(entity: string) {
  return NextResponse.json({ error: `${entity} no encontrado` }, { status: 404 });
}
