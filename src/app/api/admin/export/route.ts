import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { postulacionInclude } from "@/lib/postulaciones";
import { ESTADO_LABELS } from "@/lib/labels";

const FORMATO_COLUMNS = ["Form Web", "Postulacion Directa", "Email", "Linkedin Chat"];

function formatDate(date: Date | null): string {
  if (!date) return "";
  const value = new Date(date);
  return `${value.getUTCDate()}/${value.getUTCMonth() + 1}/${value.getUTCFullYear()}`;
}

export async function GET() {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const [postulaciones, cvs] = await Promise.all([
    prisma.postulacion.findMany({ include: postulacionInclude, orderBy: { fechaPostulacion: "desc" } }),
    prisma.cv.findMany({ orderBy: { nombre: "asc" } }),
  ]);

  const headers = [
    "Plataforma",
    "Estado",
    "Fecha de Post.",
    "Empresa",
    "Puesto",
    "URL Aviso",
    ...cvs.map((cv) => `CV - ${cv.nombre}`),
    ...FORMATO_COLUMNS,
    "Remuneración Bruta",
    "Moneda",
    "Fecha de Contacto",
    "Observaciones",
  ];

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Tracker de Postulaciones";
  const sheet = workbook.addWorksheet("Postulaciones", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.addRow(headers);
  sheet.getRow(1).font = { bold: true };

  for (const p of postulaciones) {
    const formatos = new Set(p.formatos.map((f) => f.formato.nombre));
    sheet.addRow([
      p.plataforma.nombre,
      ESTADO_LABELS[p.estado],
      formatDate(p.fechaPostulacion),
      p.empresa,
      p.puesto,
      p.urlAviso ?? "",
      ...cvs.map((cv) => (p.cvId === cv.id ? true : null)),
      ...FORMATO_COLUMNS.map((label) => (formatos.has(label) ? true : null)),
      p.remuneracionBruta ?? null,
      p.moneda ?? "",
      formatDate(p.fechaContactado),
      p.observaciones ?? "",
    ]);
  }

  sheet.columns = headers.map((header) => ({
    width: Math.min(Math.max(header.length + 2, 12), 40),
  }));
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `postulaciones-${new Date().toISOString().slice(0, 10)}.xlsx`;

  return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
