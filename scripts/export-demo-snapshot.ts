import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import Database from "better-sqlite3";

/**
 * Generates the read-only snapshot used by the GitHub Pages demo.
 *
 * Usage:
 *   npx tsx scripts/export-demo-snapshot.ts [dbPath] [outPath]
 *
 * Defaults: dev.db -> src/lib/demo/seed.json
 *
 * The snapshot is committed. The demo build never reads SQLite at runtime;
 * it imports this JSON into the client bundle.
 */

interface RowPlataforma {
  id: string;
  nombre: string;
  createdAt: string;
}

interface RowCv {
  id: string;
  nombre: string;
  createdAt: string;
}

interface RowFormato {
  id: string;
  nombre: string;
  createdAt: string;
}

interface RowEmpresa {
  id: string;
  nombre: string;
  createdAt: string;
}

interface RowEstado {
  id: string;
  codigo: string;
  nombre: string;
  createdAt: string;
}

interface RowMoneda {
  id: string;
  codigo: string;
  nombre: string;
  createdAt: string;
}

interface RowPerfil {
  id: number;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
}

interface RowPostulacion {
  id: string;
  plataformaId: string;
  estadoId: string;
  fechaPostulacion: string;
  empresaId: string;
  puesto: string;
  urlAviso: string | null;
  cvId: string | null;
  remuneracionBruta: number | null;
  monedaId: string | null;
  contacto: string | null;
  fechaContactado: string | null;
  observaciones: string | null;
  createdAt: string;
  updatedAt: string;
}

interface RowPostulacionFormato {
  formatoId: string;
}

const dbPath = resolve(process.cwd(), process.argv[2] ?? "dev.db");
const outPath = resolve(process.cwd(), process.argv[3] ?? "src/lib/demo/seed.json");

const db = new Database(dbPath, { readonly: true, fileMustExist: true });

const plataformas = db
  .prepare<RowPlataforma>('SELECT id, nombre, createdAt FROM "Plataforma" ORDER BY nombre ASC')
  .all();
const cvs = db.prepare<RowCv>('SELECT id, nombre, createdAt FROM "Cv" ORDER BY nombre ASC').all();
const formatos = db
  .prepare<RowFormato>('SELECT id, nombre, createdAt FROM "FormatoPostulacion" ORDER BY nombre ASC')
  .all();
const empresas = db
  .prepare<RowEmpresa>('SELECT id, nombre, createdAt FROM "Empresa" ORDER BY nombre ASC')
  .all();
const estados = db
  .prepare<RowEstado>('SELECT id, codigo, nombre, createdAt FROM "Estado" ORDER BY nombre ASC')
  .all();
const monedas = db
  .prepare<RowMoneda>('SELECT id, codigo, nombre, createdAt FROM "Moneda" ORDER BY nombre ASC')
  .all();

const perfil =
  db.prepare<RowPerfil>('SELECT id, linkedinUrl, portfolioUrl FROM "Perfil" WHERE id = 1').get() ?? {
    id: 1,
    linkedinUrl: null,
    portfolioUrl: null,
  };

const plataformaById = new Map(plataformas.map((p) => [p.id, p]));
const cvById = new Map(cvs.map((c) => [c.id, c]));
const empresaById = new Map(empresas.map((e) => [e.id, e]));
const estadoById = new Map(estados.map((e) => [e.id, e]));
const monedaById = new Map(monedas.map((m) => [m.id, m]));
const formatoById = new Map(formatos.map((f) => [f.id, f]));

const rows = db
  .prepare<RowPostulacion>(
    `SELECT id, plataformaId, estadoId, fechaPostulacion, empresaId, puesto, urlAviso,
            cvId, remuneracionBruta, monedaId, contacto, fechaContactado, observaciones,
            createdAt, updatedAt
     FROM "Postulacion"
     ORDER BY fechaPostulacion DESC`,
  )
  .all();

const formatosStmt = db.prepare<RowPostulacionFormato>(
  'SELECT formatoId FROM "PostulacionFormato" WHERE postulacionId = ?',
);

const postulaciones = rows.map((row) => {
  const plataforma = plataformaById.get(row.plataformaId);
  const empresa = empresaById.get(row.empresaId);
  const estado = estadoById.get(row.estadoId);
  const cv = row.cvId ? cvById.get(row.cvId) ?? null : null;
  const moneda = row.monedaId ? monedaById.get(row.monedaId) ?? null : null;

  if (!plataforma) throw new Error(`Postulación ${row.id}: plataforma ${row.plataformaId} inexistente`);
  if (!empresa) throw new Error(`Postulación ${row.id}: empresa ${row.empresaId} inexistente`);
  if (!estado) throw new Error(`Postulación ${row.id}: estado ${row.estadoId} inexistente`);

  const formatosDePostulacion = formatosStmt
    .all(row.id)
    .map(({ formatoId }) => {
      const formato = formatoById.get(formatoId);
      if (!formato) throw new Error(`Postulación ${row.id}: formato ${formatoId} inexistente`);
      return { formatoId, formato };
    });

  return {
    id: row.id,
    plataformaId: row.plataformaId,
    plataforma,
    estadoId: row.estadoId,
    estado: estado.codigo,
    fechaPostulacion: row.fechaPostulacion,
    empresaId: row.empresaId,
    empresa: empresa.nombre,
    puesto: row.puesto,
    urlAviso: row.urlAviso,
    cvId: cv?.id ?? null,
    cv,
    formatos: formatosDePostulacion,
    remuneracionBruta: row.remuneracionBruta,
    monedaId: moneda?.id ?? null,
    moneda: moneda?.codigo ?? null,
    contacto: row.contacto,
    fechaContactado: row.fechaContactado,
    observaciones: row.observaciones,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
});

db.close();

const snapshot = {
  plataformas,
  cvs,
  formatos,
  empresas,
  estados,
  monedas,
  perfil,
  postulaciones,
};

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");

console.log(
  `Snapshot generado en ${outPath}: ${postulaciones.length} postulaciones, ` +
    `${plataformas.length} plataformas, ${cvs.length} CVs, ${formatos.length} formatos, ` +
    `${empresas.length} empresas, ${estados.length} estados, ${monedas.length} monedas.`,
);
