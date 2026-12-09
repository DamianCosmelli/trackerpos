import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Catalogo, Estado, Moneda, Perfil, Postulacion } from "../src/lib/types";

/**
 * Enriches the demo snapshot with synthetic, reproducible sample data.
 *
 * Usage:
 *   npm run demo:data
 *
 * Source of truth: `src/lib/demo/seed.json`, produced by `npm run demo:snapshot`
 * from a real SQLite database. This script keeps the real postulaciones, fills
 * whatever fields are empty in them, and appends a deterministic set of
 * synthetic postulaciones so the table and the statistics panel look alive.
 *
 * Every generated id starts with `demo-`, so re-running the script replaces the
 * synthetic rows instead of duplicating them. The script is idempotent.
 *
 * Reference integrity is guaranteed by construction: catalogs are resolved by
 * name and the script fails loudly if a referenced value does not exist.
 */

interface DemoData {
  plataformas: Catalogo[];
  cvs: Catalogo[];
  formatos: Catalogo[];
  empresas: Catalogo[];
  estados: Catalogo[];
  monedas: Catalogo[];
  perfil: Perfil;
  postulaciones: Postulacion[];
}

/**
 * Share of `ENVIADO` postulaciones that already got an answer.
 * Every other state is contacted by definition. Keep this below 1 so the
 * "% contactado" KPI stays meaningful instead of pinning at 100%.
 */
const CONTACTED_ENVIADO_INDEXES = new Set([4, 12]);

// Catalogs -----------------------------------------------------------------

const CV_NAMES = ["CV Lider", "CV Dev", "CV DevOps", "CV Backend"];

const PLATAFORMA_NAMES = [
  "Linkedin",
  "EmpleosIT",
  "Indeed",
  "ZonaJobs",
  "Bumeran",
  "Glassdoor",
  "Computrabajo",
  "Consultora",
];

const FORMATO_NAMES = ["Email", "Formulario Web", "Linkedin Chat", "Postulacion Directa"];

const EMPRESA_NAMES = [
  "C&S",
  "CDA",
  "IT4W",
  "Midas Consultores",
  "Nexo Data",
  "Delta Software",
  "Bluewave Labs",
  "Cobre Digital",
  "Andina Tech",
  "Marea Systems",
  "Pampa Analytics",
  "Ruta Norte IT",
  "Orbis Cloud",
  "Lumen Datos",
  "Talca Solutions",
  "Vertex Seguros",
  "Río Claro Logística",
  "Horizonte Salud",
];

// Synthetic plan (exactly 21 entries per column) ---------------------------

const ESTADO_PLAN = [
  "ENVIADO",
  "EN_CURSO",
  "ENVIADO",
  "RECHAZADO",
  "ENVIADO",
  "STANDBY",
  "ENVIADO",
  "EN_CURSO",
  "ENVIADO",
  "RECHAZADO",
  "ENVIADO",
  "EN_CURSO",
  "ENVIADO",
  "RECHAZADO",
  "ENVIADO",
  "STANDBY",
  "ENVIADO",
  "RECHAZADO",
  "ENVIADO",
  "EN_CURSO",
  "ENVIADO",
];

const PLATAFORMA_PLAN = [
  "Linkedin",
  "EmpleosIT",
  "Linkedin",
  "Indeed",
  "ZonaJobs",
  "Linkedin",
  "Bumeran",
  "Linkedin",
  "Glassdoor",
  "Linkedin",
  "EmpleosIT",
  "Indeed",
  "Linkedin",
  "ZonaJobs",
  "Linkedin",
  "Glassdoor",
  "EmpleosIT",
  "Indeed",
  "Bumeran",
  "ZonaJobs",
  "Computrabajo",
];

const CV_PLAN = [
  "CV Dev",
  "CV DevOps",
  "CV Backend",
  "CV Dev",
  "CV Lider",
  "CV Backend",
  "CV Dev",
  "CV DevOps",
  "CV Dev",
  "CV Backend",
  "CV Lider",
  "CV DevOps",
  "CV Dev",
  "CV Backend",
  "CV DevOps",
  "CV Lider",
  "CV Dev",
  "CV Backend",
  "CV DevOps",
  "CV Lider",
  "CV Dev",
];

const EMPRESA_PLAN = [
  "Nexo Data",
  "Delta Software",
  "Bluewave Labs",
  "Cobre Digital",
  "Andina Tech",
  "Marea Systems",
  "Pampa Analytics",
  "Ruta Norte IT",
  "Orbis Cloud",
  "Lumen Datos",
  "Talca Solutions",
  "Vertex Seguros",
  "Río Claro Logística",
  "Horizonte Salud",
  "Nexo Data",
  "Delta Software",
  "Bluewave Labs",
  "Cobre Digital",
  "Andina Tech",
  "Marea Systems",
  "Pampa Analytics",
];

const PUESTO_PLAN = [
  "Desarrollador Frontend Senior",
  "Backend Node.js Senior",
  "Full Stack TypeScript",
  "SRE / DevOps",
  "Tech Lead Frontend",
  "Desarrollador React",
  "Ingeniero de Datos",
  "Backend Java",
  "Analista Funcional",
  "Arquitecto de Software",
  "Desarrollador .NET",
  "QA Automation",
  "Platform Engineer",
  "Frontend Vue",
  "Backend Go",
  "Data Engineer",
  "Desarrollador Mobile",
  "Cloud Engineer",
  "Full Stack Developer",
  "Backend Python",
  "Especialista en Seguridad",
];

const CONTACTO_PLAN = [
  "Marina Duarte",
  "Lucas Ferreyra",
  "Sofía Aguirre",
  "Tomás Berón",
  "Camila Ríos",
  "Nicolás Paz",
  "Valentina Sosa",
  "Julián Merlo",
  "Agustina Coria",
  "Federico Sarmiento",
];

const OBSERVACION_CONTACTADO = [
  "Avanzó a entrevista técnica",
  "Pidieron pretensión salarial",
  "Segunda entrevista agendada",
  "Oferta informal, a evaluar",
  "Pidieron el CV actualizado",
];

const OBSERVACION_SIN_RESPUESTA = [
  "Enviada, sin respuesta todavía",
  "A la espera de respuesta",
  "Postulación reciente",
];

const SEED_PATH = resolve(process.cwd(), "src/lib/demo/seed.json");
const DAY_MS = 86_400_000;
const CATALOG_CREATED_AT = "2026-01-05T09:00:00.000+00:00";

// Helpers ------------------------------------------------------------------

function iso(date: Date): string {
  return date.toISOString().replace("Z", "+00:00");
}

function dayAt(month: number, day: number, hour = 0): Date {
  return new Date(Date.UTC(2026, month - 1, day, hour));
}

function slug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function assertCatalog(list: Catalogo[], nombre: string, kind: string): Catalogo {
  const item = list.find((entry) => entry.nombre === nombre);
  if (!item) throw new Error(`Catálogo ${kind} inexistente: ${nombre}`);
  return item;
}

function byCodigo(list: Catalogo[], codigo: string): Catalogo | undefined {
  return list.find((entry) => entry.codigo === codigo);
}

function ensureCatalog(list: Catalogo[], nombre: string, prefix: string): Catalogo {
  const existing = list.find((entry) => entry.nombre === nombre);
  if (existing) return existing;
  const created: Catalogo = { id: `${prefix}-${slug(nombre)}`, nombre, createdAt: CATALOG_CREATED_AT };
  list.push(created);
  return created;
}

// Load and normalize the real snapshot -------------------------------------

const data = JSON.parse(readFileSync(SEED_PATH, "utf8")) as DemoData;

const reales = data.postulaciones.filter((postulacion) => !postulacion.id.startsWith("demo-"));

const cvs = data.cvs.filter(
  (cv) => CV_NAMES.includes(cv.nombre) || reales.some((postulacion) => postulacion.cvId === cv.id),
);
for (const nombre of CV_NAMES) ensureCatalog(cvs, nombre, "cv");

const plataformas = [...data.plataformas];
for (const nombre of PLATAFORMA_NAMES) ensureCatalog(plataformas, nombre, "plataforma");

const formatos = [...data.formatos];
for (const nombre of FORMATO_NAMES) ensureCatalog(formatos, nombre, "formato");

const empresas = [...data.empresas];
for (const nombre of EMPRESA_NAMES) ensureCatalog(empresas, nombre, "empresa");

const estados = data.estados;
const monedas = data.monedas;

const estadoByCodigo = (codigo: string): Catalogo => {
  const item = byCodigo(estados, codigo);
  if (!item) throw new Error(`Estado inexistente: ${codigo}`);
  return item;
};

// Fill empty fields on the real postulaciones ------------------------------

function enrichReal(postulacion: Postulacion, index: number): Postulacion {
  const contacto = postulacion.fechaContactado !== null;
  const puesto = postulacion.puesto.trim() || PUESTO_PLAN[index % PUESTO_PLAN.length];
  const cv = postulacion.cv ?? assertCatalog(cvs, CV_NAMES[(index + 1) % CV_NAMES.length], "cv");
  const formato = assertCatalog(formatos, FORMATO_NAMES[index % FORMATO_NAMES.length], "formato");
  const moneda = monedas.find((entry) => entry.id === postulacion.monedaId) ?? monedas[0];
  const remuneracion = postulacion.remuneracionBruta ?? 1_450_000 + index * 210_000;

  return {
    ...postulacion,
    puesto,
    cvId: cv.id,
    cv,
    formatos:
      postulacion.formatos.length > 0
        ? postulacion.formatos
        : [{ formatoId: formato.id, formato }],
    remuneracionBruta: remuneracion,
    monedaId: moneda.id,
    moneda: (moneda.codigo as Moneda | undefined) ?? "ARS",
    contacto: postulacion.contacto ?? CONTACTO_PLAN[index % CONTACTO_PLAN.length],
    fechaContactado:
      postulacion.fechaContactado ??
      (postulacion.estado === "ENVIADO"
        ? null
        : iso(new Date(new Date(postulacion.fechaPostulacion).getTime() + 5 * DAY_MS))),
    observaciones:
      postulacion.observaciones ??
      (contacto
        ? OBSERVACION_CONTACTADO[index % OBSERVACION_CONTACTADO.length]
        : OBSERVACION_SIN_RESPUESTA[index % OBSERVACION_SIN_RESPUESTA.length]),
  };
}

// Build synthetic postulaciones --------------------------------------------

function buildSynthetic(index: number): Postulacion {
  const estadoCodigo = ESTADO_PLAN[index];
  const estado = estadoByCodigo(estadoCodigo);
  const plataforma = assertCatalog(plataformas, PLATAFORMA_PLAN[index], "plataforma");
  const empresa = assertCatalog(empresas, EMPRESA_PLAN[index], "empresa");
  const cv = assertCatalog(cvs, CV_PLAN[index], "cv");
  const puesto = PUESTO_PLAN[index];

  const fechaPostulacion = dayAt(1 + (index % 11), 2 + ((index * 3) % 25));
  const contacted = estadoCodigo !== "ENVIADO" || CONTACTED_ENVIADO_INDEXES.has(index);
  const fechaContactado = contacted
    ? new Date(fechaPostulacion.getTime() + (3 + (index % 8)) * DAY_MS)
    : null;

  const formatoA = assertCatalog(formatos, FORMATO_NAMES[index % FORMATO_NAMES.length], "formato");
  const formatosDePostulacion = [{ formatoId: formatoA.id, formato: formatoA }];
  if (index % 3 === 0) {
    const formatoB = assertCatalog(
      formatos,
      FORMATO_NAMES[(index + 1) % FORMATO_NAMES.length],
      "formato",
    );
    if (formatoB.id !== formatoA.id) {
      formatosDePostulacion.push({ formatoId: formatoB.id, formato: formatoB });
    }
  }

  const monedaCodigo: Moneda = index === 8 ? "EUR" : index % 6 === 2 ? "USD" : "ARS";
  const moneda = monedas.find((entry) => entry.codigo === monedaCodigo);
  if (!moneda) throw new Error(`Moneda inexistente: ${monedaCodigo}`);

  const remuneracionBruta =
    monedaCodigo === "ARS"
      ? 1_200_000 + (index % 10) * 185_000
      : monedaCodigo === "USD"
        ? 2_500 + (index % 5) * 400
        : 2_800 + (index % 4) * 300;

  const createdAt = new Date(fechaPostulacion.getTime() + 9 * 3_600_000);
  const updatedAt = new Date(
    (fechaContactado ?? fechaPostulacion).getTime() + (fechaContactado ? 18 : 6) * 3_600_000,
  );

  return {
    id: `demo-${String(index + 1).padStart(3, "0")}`,
    plataformaId: plataforma.id,
    plataforma,
    estadoId: estado.id,
    estado: estadoCodigo as Estado,
    fechaPostulacion: iso(fechaPostulacion),
    empresaId: empresa.id,
    empresa: empresa.nombre,
    puesto,
    urlAviso: `https://example.com/ofertas/${slug(empresa.nombre)}-${slug(puesto)}`,
    cvId: cv.id,
    cv,
    formatos: formatosDePostulacion,
    remuneracionBruta,
    monedaId: moneda.id,
    moneda: monedaCodigo,
    contacto: CONTACTO_PLAN[index % CONTACTO_PLAN.length],
    fechaContactado: fechaContactado ? iso(fechaContactado) : null,
    observaciones: contacted
      ? OBSERVACION_CONTACTADO[index % OBSERVACION_CONTACTADO.length]
      : OBSERVACION_SIN_RESPUESTA[index % OBSERVACION_SIN_RESPUESTA.length],
    createdAt: iso(createdAt),
    updatedAt: iso(updatedAt),
  };
}

const synthetic = ESTADO_PLAN.map((_, index) => buildSynthetic(index));
const postulaciones = [...reales.map(enrichReal), ...synthetic].sort((a, b) =>
  b.fechaPostulacion.localeCompare(a.fechaPostulacion),
);

const snapshot: DemoData = {
  plataformas,
  cvs,
  formatos,
  empresas,
  estados,
  monedas,
  perfil: data.perfil,
  postulaciones,
};

writeFileSync(SEED_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");

// Summary ------------------------------------------------------------------

const countBy = <T extends string>(values: T[]): [T, number][] => {
  const map = new Map<T, number>();
  for (const value of values) map.set(value, (map.get(value) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
};

const contactadas = postulaciones.filter((postulacion) => postulacion.fechaContactado !== null);

console.log(`Snapshot actualizado en ${SEED_PATH}`);
console.log(`Postulaciones: ${postulaciones.length} (${reales.length} reales + ${synthetic.length} sintéticas)`);
console.log(`Por estado: ${countBy(postulaciones.map((p) => p.estado)).map(([k, v]) => `${k}=${v}`).join(", ")}`);
console.log(`Por plataforma: ${countBy(postulaciones.map((p) => p.plataforma.nombre)).map(([k, v]) => `${k}=${v}`).join(", ")}`);
console.log(`Por CV: ${countBy(postulaciones.map((p) => p.cv?.nombre ?? "sin CV")).map(([k, v]) => `${k}=${v}`).join(", ")}`);
console.log(`Contactadas: ${contactadas.length}/${postulaciones.length} (${((contactadas.length / postulaciones.length) * 100).toFixed(1)}%)`);
