import seed from "@/lib/demo/seed.json";
import type {
  Catalogo,
  Estado,
  ImportResult,
  Moneda,
  Perfil,
  Postulacion,
  PostulacionFilters,
  PostulacionFormValues,
  Stats,
} from "@/lib/types";

/**
 * Demo data source.
 *
 * The GitHub Pages demo is fully static: there is no server, no API and no
 * persistence. This module keeps the same public surface as the real API
 * client, but every read comes from a committed snapshot and every write
 * mutates an in-memory store. Reloading the page resets the data.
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

const data: DemoData = structuredClone(seed as unknown as DemoData);

const EMPTY_FILTERS: PostulacionFilters = {
  estado: [],
  plataformaId: [],
  cvId: [],
  moneda: [],
  q: "",
  fechaDesde: "",
  fechaHasta: "",
};

function now(): string {
  return new Date().toISOString();
}

function uid(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && "randomUUID" in cryptoApi) return cryptoApi.randomUUID();
  return `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function byNombre(list: Catalogo[]): Catalogo[] {
  return [...list].sort((a, b) => a.nombre.localeCompare(b.nombre));
}

function catalogList(endpoint: string): Catalogo[] {
  switch (endpoint) {
    case "plataformas":
      return data.plataformas;
    case "cv":
      return data.cvs;
    case "formatos":
      return data.formatos;
    case "empresas":
      return data.empresas;
    case "estados":
      return data.estados;
    case "monedas":
      return data.monedas;
    default:
      throw new Error(`Catálogo desconocido: ${endpoint}`);
  }
}

function assertNombre(nombre: string): string {
  const trimmed = nombre.trim();
  if (!trimmed) throw new Error("El nombre es obligatorio");
  return trimmed;
}

function assertUnique(list: Catalogo[], nombre: string): void {
  if (list.some((item) => item.nombre.toLowerCase() === nombre.toLowerCase())) {
    throw new Error("Ya existe un valor con ese nombre");
  }
}

function createCatalogItem(endpoint: string, nombre: string): Catalogo {
  const list = catalogList(endpoint);
  const clean = assertNombre(nombre);
  assertUnique(list, clean);

  const item: Catalogo = { id: uid(), nombre: clean, createdAt: now() };
  if (endpoint === "estados" || endpoint === "monedas") {
    item.codigo = clean.toUpperCase().replace(/\s+/g, "_");
  }
  list.push(item);
  return item;
}

function toDateIso(value: string | null | undefined): string | null {
  if (!value) return null;
  return new Date(`${value.slice(0, 10)}T00:00:00.000Z`).toISOString();
}

function buildPostulacion(values: PostulacionFormValues, base?: Postulacion): Postulacion {
  const plataforma = data.plataformas.find((item) => item.id === values.plataformaId);
  if (!plataforma) throw new Error("Elegí una plataforma");

  const empresa = data.empresas.find((item) => item.id === values.empresaId);
  if (!empresa) throw new Error("La empresa es obligatoria");

  const estadoCatalogo = data.estados.find((item) => item.codigo === values.estado);
  const monedaCatalogo = values.moneda
    ? data.monedas.find((item) => item.codigo === values.moneda) ?? null
    : null;
  const cv = values.cvId ? data.cvs.find((item) => item.id === values.cvId) ?? null : null;

  const formatos = values.formatoIds.flatMap((formatoId) => {
    const formato = data.formatos.find((item) => item.id === formatoId);
    return formato ? [{ formatoId, formato }] : [];
  });

  const timestamp = now();
  const fechaPostulacion =
    toDateIso(values.fechaPostulacion) ?? base?.fechaPostulacion ?? timestamp;

  return {
    id: base?.id ?? uid(),
    plataformaId: plataforma.id,
    plataforma,
    estadoId: estadoCatalogo?.id ?? base?.estadoId ?? values.estado,
    estado: values.estado,
    fechaPostulacion,
    empresaId: empresa.id,
    empresa: empresa.nombre,
    puesto: values.puesto ?? "",
    urlAviso: values.urlAviso || null,
    cvId: cv?.id ?? null,
    cv,
    formatos,
    remuneracionBruta: values.remuneracionBruta ? Number(values.remuneracionBruta) : null,
    monedaId: monedaCatalogo?.id ?? null,
    moneda: (monedaCatalogo?.codigo as Moneda | undefined) ?? null,
    contacto: values.contacto || null,
    fechaContactado: toDateIso(values.fechaContactado),
    observaciones: values.observaciones || null,
    createdAt: base?.createdAt ?? timestamp,
    updatedAt: timestamp,
  };
}

function matchesFilters(postulacion: Postulacion, filters: PostulacionFilters): boolean {
  if (filters.estado.length && !filters.estado.includes(postulacion.estado)) return false;
  if (filters.plataformaId.length && !filters.plataformaId.includes(postulacion.plataformaId)) {
    return false;
  }
  if (filters.cvId.length && (!postulacion.cvId || !filters.cvId.includes(postulacion.cvId))) {
    return false;
  }
  if (
    filters.moneda.length &&
    (!postulacion.moneda || !filters.moneda.includes(postulacion.moneda))
  ) {
    return false;
  }

  const fecha = postulacion.fechaPostulacion.slice(0, 10);
  if (filters.fechaDesde && fecha < filters.fechaDesde) return false;
  if (filters.fechaHasta && fecha > filters.fechaHasta) return false;

  const query = filters.q.trim().toLowerCase();
  if (query) {
    const haystack = [postulacion.empresa, postulacion.puesto, postulacion.contacto ?? ""];
    if (!haystack.some((value) => value.toLowerCase().includes(query))) return false;
  }

  return true;
}

// Catalogs -----------------------------------------------------------------

export function fetchPlataformas(): Promise<Catalogo[]> {
  return Promise.resolve(byNombre(data.plataformas));
}

export function createPlataforma(nombre: string): Promise<Catalogo> {
  return Promise.resolve(createCatalogItem("plataformas", nombre));
}

export function fetchCvs(): Promise<Catalogo[]> {
  return Promise.resolve(byNombre(data.cvs));
}

export function createCv(nombre: string): Promise<Catalogo> {
  return Promise.resolve(createCatalogItem("cv", nombre));
}

export function fetchFormatos(): Promise<Catalogo[]> {
  return Promise.resolve(byNombre(data.formatos));
}

export function createFormato(nombre: string): Promise<Catalogo> {
  return Promise.resolve(createCatalogItem("formatos", nombre));
}

export function fetchEmpresas(): Promise<Catalogo[]> {
  return Promise.resolve(byNombre(data.empresas));
}

export function createEmpresa(nombre: string): Promise<Catalogo> {
  return Promise.resolve(createCatalogItem("empresas", nombre));
}

export function fetchEstados(): Promise<Catalogo[]> {
  return Promise.resolve(byNombre(data.estados));
}

export function fetchMonedas(): Promise<Catalogo[]> {
  return Promise.resolve(byNombre(data.monedas));
}

export function fetchCatalog(endpoint: string): Promise<Catalogo[]> {
  return Promise.resolve(byNombre(catalogList(endpoint)));
}

export function createCatalog(endpoint: string, nombre: string): Promise<Catalogo> {
  return Promise.resolve(createCatalogItem(endpoint, nombre));
}

export function updateCatalog(endpoint: string, id: string, nombre: string): Promise<Catalogo> {
  const list = catalogList(endpoint);
  const item = list.find((entry) => entry.id === id);
  if (!item) throw new Error("Registro no encontrado");
  const clean = assertNombre(nombre);
  const duplicated = list.some(
    (entry) => entry.id !== id && entry.nombre.toLowerCase() === clean.toLowerCase(),
  );
  if (duplicated) throw new Error("Ya existe un valor con ese nombre");
  item.nombre = clean;
  return Promise.resolve(item);
}

export function deleteCatalog(endpoint: string, id: string): Promise<void> {
  const list = catalogList(endpoint);
  const index = list.findIndex((entry) => entry.id === id);
  if (index === -1) throw new Error("Registro no encontrado");
  list.splice(index, 1);
  return Promise.resolve();
}

// Profile ------------------------------------------------------------------

export function fetchPerfil(): Promise<Perfil> {
  return Promise.resolve({ ...data.perfil });
}

export function updatePerfil(values: {
  linkedinUrl: string;
  portfolioUrl: string;
}): Promise<Perfil> {
  data.perfil.linkedinUrl = values.linkedinUrl || null;
  data.perfil.portfolioUrl = values.portfolioUrl || null;
  return Promise.resolve({ ...data.perfil });
}

// Postulaciones ------------------------------------------------------------

export function fetchPostulaciones(
  filters: Partial<PostulacionFilters> = {},
): Promise<Postulacion[]> {
  const merged: PostulacionFilters = { ...EMPTY_FILTERS, ...filters };
  return Promise.resolve(
    data.postulaciones
      .filter((postulacion) => matchesFilters(postulacion, merged))
      .slice()
      .sort((a, b) => b.fechaPostulacion.localeCompare(a.fechaPostulacion)),
  );
}

export function createPostulacion(values: PostulacionFormValues): Promise<Postulacion> {
  const created = buildPostulacion(values);
  data.postulaciones.push(created);
  return Promise.resolve(created);
}

export function updatePostulacion(
  id: string,
  values: PostulacionFormValues,
): Promise<Postulacion> {
  const index = data.postulaciones.findIndex((postulacion) => postulacion.id === id);
  if (index === -1) throw new Error("La postulación no existe");
  const updated = buildPostulacion(values, data.postulaciones[index]);
  data.postulaciones[index] = updated;
  return Promise.resolve(updated);
}

export function deletePostulacion(id: string): Promise<void> {
  const index = data.postulaciones.findIndex((postulacion) => postulacion.id === id);
  if (index !== -1) data.postulaciones.splice(index, 1);
  return Promise.resolve();
}

export function updateEstado(id: string, estado: Estado): Promise<Postulacion> {
  const postulacion = data.postulaciones.find((entry) => entry.id === id);
  if (!postulacion) throw new Error("La postulación no existe");
  const catalogo = data.estados.find((entry) => entry.codigo === estado);
  postulacion.estado = estado;
  postulacion.estadoId = catalogo?.id ?? postulacion.estadoId;
  postulacion.updatedAt = now();
  return Promise.resolve({ ...postulacion });
}

export function fetchStats(): Promise<Stats> {
  const totalRegistros = data.postulaciones.length;
  const totalContactado = data.postulaciones.filter(
    (postulacion) => postulacion.fechaContactado !== null,
  ).length;

  const porEstado = data.estados
    .map((estado) => ({
      estado: estado.codigo as Estado,
      total: data.postulaciones.filter(
        (postulacion) => postulacion.estado === estado.codigo,
      ).length,
    }))
    .filter((entry) => entry.total > 0);

  const porPlataforma = data.plataformas
    .map((plataforma) => ({
      plataformaId: plataforma.id,
      nombre: plataforma.nombre,
      total: data.postulaciones.filter(
        (postulacion) => postulacion.plataformaId === plataforma.id,
      ).length,
    }))
    .filter((entry) => entry.total > 0);

  return Promise.resolve({
    porEstado,
    porPlataforma,
    totalRegistros,
    totalContactado,
    porcentajeContactado: totalRegistros === 0 ? 0 : (totalContactado / totalRegistros) * 100,
  });
}

// Not available in the demo ------------------------------------------------

export interface SessionInfo {
  username: string;
}

export function fetchSession(): Promise<SessionInfo | null> {
  return Promise.resolve(null);
}

export function login(): Promise<SessionInfo> {
  return Promise.reject(new Error("El login no está disponible en la demo"));
}

export function logout(): Promise<void> {
  return Promise.resolve();
}

export function changePassword(): Promise<void> {
  return Promise.reject(new Error("El cambio de contraseña no está disponible en la demo"));
}

export function importExcel(): Promise<ImportResult> {
  return Promise.reject(new Error("La importación desde Excel no está disponible en la demo"));
}
