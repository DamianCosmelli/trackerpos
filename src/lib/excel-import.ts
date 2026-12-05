import ExcelJS from "exceljs";
import { parse as parseDate, isValid } from "date-fns";
import { estadoValues, monedaValues } from "@/lib/validation";

const FORMATO_COLUMN_LABELS = ["Form Web", "Postulacion Directa", "Email", "Linkedin Chat"];

const ESTADO_BY_NORMALIZED: Record<string, (typeof estadoValues)[number]> = {
  enviado: "ENVIADO",
  encurso: "EN_CURSO",
  rechazado: "RECHAZADO",
  standby: "STANDBY",
};

export interface ParsedPostulacionRow {
  fila: number;
  plataformaNombre: string;
  estado: (typeof estadoValues)[number];
  fechaPostulacion: Date;
  empresa: string;
  puesto: string;
  urlAviso: string | null;
  cvNombre: string | null;
  formatoNombres: string[];
  remuneracionBruta: number | null;
  moneda: (typeof monedaValues)[number];
  fechaContactado: Date | null;
  observaciones: string | null;
}

export interface ImportRowError {
  fila: number;
  motivo: string;
}

export interface ParsedWorkbook {
  rows: ParsedPostulacionRow[];
  errors: ImportRowError[];
}

function normalizeLabel(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function normalizeForEstado(value: unknown): string {
  return normalizeLabel(value).replace(/\s+/g, "");
}

function parseMoneda(value: string): (typeof monedaValues)[number] {
  const text = normalizeLabel(value).replace(/\./g, "");
  if (text === "usd" || text.startsWith("dolar") || text.startsWith("dólar")) return "USD";
  if (text === "eur" || text.startsWith("euro")) return "EUR";
  return "ARS";
}

function cellText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object" && "text" in value) return String((value as { text: unknown }).text ?? "");
  if (typeof value === "object" && "result" in value) return String((value as { result: unknown }).result ?? "");
  return String(value).trim();
}

function cellBoolean(value: ExcelJS.CellValue): boolean {
  if (typeof value === "boolean") return value;
  const text = cellText(value).trim().toLowerCase();
  return text === "true" || text === "1" || text === "verdadero";
}

function cellDate(value: ExcelJS.CellValue): Date | null {
  if (value instanceof Date) return isValid(value) ? value : null;
  const text = cellText(value).trim();
  if (!text) return null;
  const parsed = parseDate(text, "d/M/yyyy", new Date());
  return isValid(parsed) ? parsed : null;
}

function cellNumber(value: ExcelJS.CellValue): number | null {
  if (typeof value === "number") return value;
  const text = cellText(value).trim().replace(/[^\d.,-]/g, "").replace(",", ".");
  if (!text) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

interface ColumnMap {
  plataforma: number;
  estado: number;
  fechaPostulacion: number;
  empresa: number;
  puesto: number;
  urlAviso: number | null;
  cvColumns: { col: number; nombre: string }[];
  formatoColumns: { col: number; nombre: string }[];
  remuneracionBruta: number | null;
  moneda: number | null;
  fechaContactado: number | null;
  observaciones: number | null;
  url: number | null;
  usuario: number | null;
  pass: number | null;
}

function findHeaderRow(worksheet: ExcelJS.Worksheet): ExcelJS.Row | null {
  for (let r = 1; r <= Math.min(worksheet.rowCount, 30); r++) {
    const row = worksheet.getRow(r);
    let found = false;
    row.eachCell({ includeEmpty: false }, (cell) => {
      if (normalizeLabel(cell.value) === "plataforma") found = true;
    });
    if (found) return row;
  }
  return null;
}

function buildColumnMap(headerRow: ExcelJS.Row): ColumnMap {
  const byLabel = new Map<string, number>();
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const label = normalizeLabel(cell.value);
    if (label && !byLabel.has(label)) byLabel.set(label, colNumber);
  });

  const find = (predicate: (label: string) => boolean): number | null => {
    for (const [label, col] of byLabel) {
      if (predicate(label)) return col;
    }
    return null;
  };

  const plataforma = find((l) => l === "plataforma");
  const estado = find((l) => l === "estado");
  const fechaPostulacion = find((l) => l.startsWith("fecha de post"));
  const empresa = find((l) => l === "empresa");
  const puesto = find((l) => l === "puesto");
  const urlAviso = find((l) => l === "url aviso");
  const remuneracionBruta = find((l) => l.startsWith("rem"));
  const moneda = find((l) => l === "moneda");
  const fechaContactado = find((l) => l.startsWith("fecha de contacto"));
  const observaciones = find((l) => l === "observaciones");
  const url = find((l) => l === "url");
  const usuario = find((l) => l === "usuario");
  const pass = find((l) => l === "pass");

  if (!plataforma || !estado || !fechaPostulacion || !empresa || !puesto) {
    throw new Error(
      "El encabezado del excel no tiene las columnas obligatorias (Plataforma, Estado, Fecha de Post., Empresa, Puesto)",
    );
  }

  const formatoColumns: { col: number; nombre: string }[] = [];
  for (const label of FORMATO_COLUMN_LABELS) {
    const col = byLabel.get(normalizeLabel(label));
    if (col) formatoColumns.push({ col, nombre: label });
  }

  // Columnas de CV: booleanas dinámicas entre "URL Aviso" y la primera columna de Formato.
  const formatoColStart = Math.min(...formatoColumns.map((f) => f.col), Infinity);
  const cvColumns: { col: number; nombre: string }[] = [];
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    if (!urlAviso || colNumber <= urlAviso || colNumber >= formatoColStart) return;
    const raw = cellText(cell.value).trim();
    if (!raw) return;
    const nombre = raw.replace(/^cv\s*-?\s*/i, "").trim() || raw;
    cvColumns.push({ col: colNumber, nombre });
  });

  return {
    plataforma,
    estado,
    fechaPostulacion,
    empresa,
    puesto,
    urlAviso,
    cvColumns,
    formatoColumns,
    remuneracionBruta,
    moneda,
    fechaContactado,
    observaciones,
    url,
    usuario,
    pass,
  };
}

function isRowEmpty(row: ExcelJS.Row): boolean {
  let hasValue = false;
  row.eachCell({ includeEmpty: false }, (cell) => {
    if (cellText(cell.value).trim()) hasValue = true;
  });
  return !hasValue;
}

export async function parseExcelBuffer(buffer: Buffer): Promise<ParsedWorkbook> {
  const workbook = new ExcelJS.Workbook();
  // exceljs's own .d.ts shadows `Buffer` with a minimal ArrayBuffer-shaped placeholder,
  // which Node's real Buffer type doesn't structurally satisfy. Runtime accepts a Buffer fine.
  await workbook.xlsx.load(buffer as never);
  const worksheet = workbook.worksheets[0];
  if (!worksheet) throw new Error("El archivo no tiene hojas");

  const headerRow = findHeaderRow(worksheet);
  if (!headerRow) {
    throw new Error("No se encontró la fila de encabezado (columna 'Plataforma')");
  }
  const columns = buildColumnMap(headerRow);

  const rows: ParsedPostulacionRow[] = [];
  const errors: ImportRowError[] = [];

  for (let r = headerRow.number + 1; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    if (isRowEmpty(row)) continue;

    const plataformaNombre = cellText(row.getCell(columns.plataforma).value).trim();
    const estadoTexto = cellText(row.getCell(columns.estado).value);
    const empresa = cellText(row.getCell(columns.empresa).value).trim();
    const puesto = cellText(row.getCell(columns.puesto).value).trim();
    const fechaPostulacion = cellDate(row.getCell(columns.fechaPostulacion).value);
    const estado = ESTADO_BY_NORMALIZED[normalizeForEstado(estadoTexto)];

    if (!plataformaNombre) {
      errors.push({ fila: r, motivo: "Falta la plataforma" });
      continue;
    }
    if (!estado) {
      errors.push({ fila: r, motivo: `Estado "${estadoTexto}" no reconocido` });
      continue;
    }
    if (!empresa) {
      errors.push({ fila: r, motivo: "Falta la empresa" });
      continue;
    }
    if (!fechaPostulacion) {
      errors.push({ fila: r, motivo: "Fecha de postulación inválida o faltante" });
      continue;
    }

    const urlAviso = columns.urlAviso ? cellText(row.getCell(columns.urlAviso).value).trim() || null : null;

    let cvNombre: string | null = null;
    for (const cvColumn of columns.cvColumns) {
      if (cellBoolean(row.getCell(cvColumn.col).value)) {
        cvNombre = cvColumn.nombre;
        break;
      }
    }

    const formatoNombres = columns.formatoColumns
      .filter((f) => cellBoolean(row.getCell(f.col).value))
      .map((f) => f.nombre);

    const remuneracionBruta = columns.remuneracionBruta
      ? cellNumber(row.getCell(columns.remuneracionBruta).value)
      : null;
    const moneda = parseMoneda(columns.moneda ? cellText(row.getCell(columns.moneda).value) : "");
    const fechaContactado = columns.fechaContactado ? cellDate(row.getCell(columns.fechaContactado).value) : null;

    const observacionesBase = columns.observaciones ? cellText(row.getCell(columns.observaciones).value).trim() : "";
    const accesoPartes: string[] = [];
    if (columns.url) {
      const v = cellText(row.getCell(columns.url).value).trim();
      if (v) accesoPartes.push(`URL: ${v}`);
    }
    if (columns.usuario) {
      const v = cellText(row.getCell(columns.usuario).value).trim();
      if (v) accesoPartes.push(`usuario: ${v}`);
    }
    if (columns.pass) {
      const v = cellText(row.getCell(columns.pass).value).trim();
      if (v) accesoPartes.push(`pass: ${v}`);
    }
    const accesoTexto = accesoPartes.length ? `[Acceso] ${accesoPartes.join(" | ")}` : "";
    const observaciones = [observacionesBase, accesoTexto].filter(Boolean).join("\n") || null;

    rows.push({
      fila: r,
      plataformaNombre,
      estado,
      fechaPostulacion,
      empresa,
      puesto,
      urlAviso,
      cvNombre,
      formatoNombres,
      remuneracionBruta,
      moneda,
      fechaContactado,
      observaciones,
    });
  }

  return { rows, errors };
}
