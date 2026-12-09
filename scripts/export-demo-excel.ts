import ExcelJS from "exceljs";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Catalogo, Postulacion } from "../src/lib/types";

/**
 * Exports the demo snapshot to an .xlsx that the real importer accepts.
 *
 * Usage:
 *   npm run demo:excel
 *   npm run demo:excel -- [outPath] [--synthetic-only]
 *
 * The column layout is dictated by `src/lib/excel-import.ts` on the
 * `feat/vps_hosting` branch, which is the importer the development
 * environment runs. Two of its rules drive everything below:
 *
 * 1. The header row is found by the cell whose text is exactly "plataforma".
 * 2. Columns between "URL Aviso" and the remuneration column are split by
 *    position: headers starting with "CV" become CV toggles (the "CV " prefix
 *    is stripped to derive the catalog name), every other header becomes a
 *    formato toggle. At least one formato column must exist, otherwise the
 *    parser swallows the trailing columns as CV toggles.
 *
 * Known limits of the importer, not of this file:
 * - `contacto` is never persisted by the import flow, so it is not exported.
 * - CV catalog names lose their "CV " prefix ("CV Lider" -> "Lider").
 */

interface DemoData {
  plataformas: Catalogo[];
  cvs: Catalogo[];
  formatos: Catalogo[];
  empresas: Catalogo[];
  estados: Catalogo[];
  monedas: Catalogo[];
  postulaciones: Postulacion[];
}

const args = process.argv.slice(2);
const syntheticOnly = args.includes("--synthetic-only");
const outPath = resolve(process.cwd(), args.find((arg) => !arg.startsWith("--")) ?? "demo-import.xlsx");

const seedPath = resolve(process.cwd(), "src/lib/demo/seed.json");
const data = JSON.parse(readFileSync(seedPath, "utf8")) as DemoData;

const ESTADO_NOMBRES: Record<string, string> = {
  ENVIADO: "Enviado",
  EN_CURSO: "En Curso",
  RECHAZADO: "Rechazado",
  STANDBY: "StandBy",
};

function cvHeader(cv: Catalogo): string {
  return `CV ${cv.nombre.replace(/^CV\s+/i, "")}`;
}

function dateCell(iso: string | null): Date | undefined {
  if (!iso) return undefined;
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  // Local midnight: exceljs serializes dates relative to the local offset, so
  // this is the value that round-trips to the same calendar day.
  return new Date(year, month - 1, day);
}

const cvHeaders = data.cvs.map(cvHeader);
const formatoHeaders = data.formatos.map((formato) => formato.nombre);

if (formatoHeaders.length === 0) {
  throw new Error(
    "El snapshot no tiene formatos: el importador trataría las columnas finales como CVs.",
  );
}

const rows = data.postulaciones.filter(
  (postulacion) => !syntheticOnly || postulacion.id.startsWith("demo-"),
);

const workbook = new ExcelJS.Workbook();
workbook.creator = "TrackerPOS demo";
workbook.created = new Date();

const worksheet = workbook.addWorksheet("Postulaciones");

const header = [
  "Plataforma",
  "Estado",
  "Fecha de Post.",
  "Empresa",
  "Puesto",
  "URL Aviso",
  ...cvHeaders,
  ...formatoHeaders,
  "Remuneración Bruta",
  "Moneda",
  "Fecha de Contacto",
  "Observaciones",
];

worksheet.addRow(header);

const CV_START = 7;
const FORMATO_START = CV_START + cvHeaders.length;
const REMUNERACION_COL = FORMATO_START + formatoHeaders.length;
const MONEDA_COL = REMUNERACION_COL + 1;
const FECHA_CONTACTO_COL = MONEDA_COL + 1;
const OBSERVACIONES_COL = FECHA_CONTACTO_COL + 1;

for (const postulacion of rows) {
  const row = worksheet.addRow([]);

  row.getCell(1).value = postulacion.plataforma.nombre;
  row.getCell(2).value = ESTADO_NOMBRES[postulacion.estado] ?? postulacion.estado;
  const fechaPostulacion = dateCell(postulacion.fechaPostulacion);
  if (fechaPostulacion) row.getCell(3).value = fechaPostulacion;
  row.getCell(4).value = postulacion.empresa;
  row.getCell(5).value = postulacion.puesto;
  if (postulacion.urlAviso) row.getCell(6).value = postulacion.urlAviso;

  data.cvs.forEach((cv, index) => {
    if (postulacion.cvId === cv.id) row.getCell(CV_START + index).value = true;
  });

  data.formatos.forEach((formato, index) => {
    if (postulacion.formatos.some((entry) => entry.formatoId === formato.id)) {
      row.getCell(FORMATO_START + index).value = true;
    }
  });

  if (postulacion.remuneracionBruta !== null) {
    row.getCell(REMUNERACION_COL).value = postulacion.remuneracionBruta;
  }
  if (postulacion.moneda) row.getCell(MONEDA_COL).value = postulacion.moneda;

  const fechaContactado = dateCell(postulacion.fechaContactado);
  if (fechaContactado) row.getCell(FECHA_CONTACTO_COL).value = fechaContactado;

  if (postulacion.observaciones) row.getCell(OBSERVACIONES_COL).value = postulacion.observaciones;

  row.getCell(3).numFmt = "dd/mm/yyyy";
  row.getCell(FECHA_CONTACTO_COL).numFmt = "dd/mm/yyyy";
}

const headerRow = worksheet.getRow(1);
headerRow.font = { bold: true };
headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8EDF5" } };
headerRow.alignment = { vertical: "middle" };

worksheet.views = [{ state: "frozen", ySplit: 1 }];
worksheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: OBSERVACIONES_COL } };

const widths: Record<number, number> = {
  1: 16,
  2: 14,
  3: 14,
  4: 26,
  5: 32,
  6: 46,
};
for (let column = 1; column <= OBSERVACIONES_COL; column++) {
  worksheet.getColumn(column).width = widths[column] ?? 14;
}
worksheet.getColumn(OBSERVACIONES_COL).width = 46;

workbook.xlsx
  .writeFile(outPath)
  .then(() => {
    console.log(`Excel generado en ${outPath}`);
    console.log(
      `Filas: ${rows.length}${syntheticOnly ? " (solo sintéticas)" : " (reales + sintéticas)"} · ${OBSERVACIONES_COL} columnas`,
    );
    console.log(`CVs: ${cvHeaders.join(", ")}`);
    console.log(`Formatos: ${formatoHeaders.join(", ")}`);
    console.log('Recordá: el importador descarta "contacto" y guarda los CVs sin el prefijo "CV ".');
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
