import type {
  Catalogo,
  Estado,
  ImportResult,
  Perfil,
  Postulacion,
  PostulacionFilters,
  PostulacionFormValues,
  Stats,
} from "@/lib/types";

interface ApiErrorBody {
  error?: string;
  issues?: { path: (string | number)[]; message: string }[];
}

async function handle<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body: ApiErrorBody = await response.json().catch(() => ({ error: response.statusText }));
    const detail = body.issues?.[0]?.message;
    throw new Error(detail ? `${body.error}: ${detail}` : (body.error ?? "Error inesperado"));
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export function fetchPlataformas(): Promise<Catalogo[]> {
  return fetch("/api/plataformas").then((r) => handle(r));
}

export function createPlataforma(nombre: string): Promise<Catalogo> {
  return fetch("/api/plataformas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre }),
  }).then((r) => handle(r));
}

export function fetchCvs(): Promise<Catalogo[]> {
  return fetch("/api/cv").then((r) => handle(r));
}

export function createCv(nombre: string): Promise<Catalogo> {
  return fetch("/api/cv", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre }),
  }).then((r) => handle(r));
}

export function fetchFormatos(): Promise<Catalogo[]> {
  return fetch("/api/formatos").then((r) => handle(r));
}

export function createFormato(nombre: string): Promise<Catalogo> {
  return fetch("/api/formatos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre }),
  }).then((r) => handle(r));
}

export function fetchEmpresas(): Promise<Catalogo[]> {
  return fetch("/api/empresas").then((r) => handle(r));
}

export function fetchEstados(): Promise<Catalogo[]> {
  return fetch("/api/estados").then((r) => handle(r));
}

export function fetchMonedas(): Promise<Catalogo[]> {
  return fetch("/api/monedas").then((r) => handle(r));
}

export function fetchCatalog(endpoint: string): Promise<Catalogo[]> {
  return fetch(`/api/${endpoint}`).then((r) => handle(r));
}

export function createCatalog(endpoint: string, nombre: string): Promise<Catalogo> {
  return fetch(`/api/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre }),
  }).then((r) => handle(r));
}

export function updateCatalog(endpoint: string, id: string, nombre: string): Promise<Catalogo> {
  return fetch(`/api/${endpoint}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre }),
  }).then((r) => handle(r));
}

export function deleteCatalog(endpoint: string, id: string): Promise<void> {
  return fetch(`/api/${endpoint}/${id}`, { method: "DELETE" }).then((r) => handle(r));
}

export function createEmpresa(nombre: string): Promise<Catalogo> {
  return fetch("/api/empresas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre }),
  }).then((r) => handle(r));
}

export function fetchPerfil(): Promise<Perfil> {
  return fetch("/api/perfil").then((r) => handle(r));
}

export function updatePerfil(data: { linkedinUrl: string; portfolioUrl: string }): Promise<Perfil> {
  return fetch("/api/perfil", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }).then((r) => handle(r));
}

function buildFiltersQuery(filters: Partial<PostulacionFilters>): string {
  const params = new URLSearchParams();
  filters.estado?.forEach((v) => params.append("estado", v));
  filters.plataformaId?.forEach((v) => params.append("plataformaId", v));
  filters.cvId?.forEach((v) => params.append("cvId", v));
  filters.moneda?.forEach((v) => params.append("moneda", v));
  if (filters.q) params.set("q", filters.q);
  if (filters.fechaDesde) params.set("fechaDesde", filters.fechaDesde);
  if (filters.fechaHasta) params.set("fechaHasta", filters.fechaHasta);
  return params.toString();
}

export function fetchPostulaciones(filters: Partial<PostulacionFilters> = {}): Promise<Postulacion[]> {
  const query = buildFiltersQuery(filters);
  return fetch(`/api/postulaciones${query ? `?${query}` : ""}`).then((r) => handle(r));
}

function toPayload(values: PostulacionFormValues) {
  return {
    plataformaId: values.plataformaId,
    estado: values.estado,
    fechaPostulacion: values.fechaPostulacion,
    empresaId: values.empresaId,
    puesto: values.puesto,
    urlAviso: values.urlAviso || undefined,
    cvId: values.cvId || null,
    formatoIds: values.formatoIds,
    remuneracionBruta: values.remuneracionBruta ? Number(values.remuneracionBruta) : null,
    moneda: values.moneda || null,
    contacto: values.contacto || undefined,
    fechaContactado: values.fechaContactado || null,
    observaciones: values.observaciones || undefined,
  };
}

export function createPostulacion(values: PostulacionFormValues): Promise<Postulacion> {
  return fetch("/api/postulaciones", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(toPayload(values)),
  }).then((r) => handle(r));
}

export function updatePostulacion(id: string, values: PostulacionFormValues): Promise<Postulacion> {
  return fetch(`/api/postulaciones/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(toPayload(values)),
  }).then((r) => handle(r));
}

export function deletePostulacion(id: string): Promise<void> {
  return fetch(`/api/postulaciones/${id}`, { method: "DELETE" }).then((r) => handle(r));
}

export function updateEstado(id: string, estado: Estado): Promise<Postulacion> {
  return fetch(`/api/postulaciones/${id}/estado`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ estado }),
  }).then((r) => handle(r));
}

export function fetchStats(): Promise<Stats> {
  return fetch("/api/stats").then((r) => handle(r));
}

export async function importExcel(file: File): Promise<ImportResult> {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch("/api/import", { method: "POST", body: formData });
  return handle(response);
}

export interface SessionInfo {
  username: string;
}

export async function fetchSession(): Promise<SessionInfo | null> {
  const body = await fetch("/api/auth/session", { cache: "no-store" }).then((r) =>
    handle<{ username: string | null }>(r),
  );
  return body.username ? { username: body.username } : null;
}

export function login(username: string, password: string): Promise<SessionInfo> {
  return fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  }).then((r) => handle<SessionInfo>(r));
}

export function logout(): Promise<void> {
  return fetch("/api/auth/logout", { method: "POST" }).then((r) => handle<void>(r));
}

export function changePassword(data: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<void> {
  return fetch("/api/auth/password", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }).then((r) => handle<void>(r));
}
