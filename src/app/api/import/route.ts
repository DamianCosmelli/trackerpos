import { NextResponse } from "next/server";
import { parseExcelBuffer } from "@/lib/excel-import";
import { persistParsedRows } from "@/lib/import-persist";

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Falta el archivo (campo 'file')" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let parsed;
  try {
    parsed = await parseExcelBuffer(buffer);
  } catch (error) {
    const motivo = error instanceof Error ? error.message : "No se pudo leer el archivo";
    return NextResponse.json({ error: motivo }, { status: 400 });
  }

  const { importados, errores } = await persistParsedRows(parsed.rows);

  return NextResponse.json({
    totalFilas: parsed.rows.length + parsed.errors.length,
    importados,
    errores: [...parsed.errors, ...errores].sort((a, b) => a.fila - b.fila),
  });
}
