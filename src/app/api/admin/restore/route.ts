import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth";
import { restoreDatabaseBackup } from "@/lib/database-backup";

export async function POST(request: Request) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Falta el archivo (campo 'file')" }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await restoreDatabaseBackup(buffer);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo restaurar el backup";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
