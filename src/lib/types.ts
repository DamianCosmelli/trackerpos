export type Estado = "ENVIADO" | "EN_CURSO" | "RECHAZADO" | "STANDBY" | (string & {});
export type Moneda = "ARS" | "USD" | "EUR" | (string & {});

export interface Catalogo {
  id: string;
  nombre: string;
  createdAt: string;
  codigo?: string;
}

export interface Perfil {
  id: number;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
}

export interface Postulacion {
  id: string;
  plataformaId: string;
  plataforma: Catalogo;
  estadoId: string;
  estado: Estado;
  fechaPostulacion: string;
  empresaId: string;
  empresa: string;
  puesto: string;
  urlAviso: string | null;
  cvId: string | null;
  cv: Catalogo | null;
  formatos: { formatoId: string; formato: Catalogo }[];
  remuneracionBruta: number | null;
  monedaId: string | null;
  moneda: Moneda | null;
  contacto: string | null;
  fechaContactado: string | null;
  observaciones: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PostulacionFormValues {
  plataformaId: string;
  estado: Estado;
  fechaPostulacion: string;
  empresaId: string;
  puesto: string;
  urlAviso: string;
  cvId: string | null;
  formatoIds: string[];
  remuneracionBruta: string;
  moneda: Moneda | "";
  contacto: string;
  fechaContactado: string;
  observaciones: string;
}

export interface PostulacionFilters {
  estado: Estado[];
  plataformaId: string[];
  cvId: string[];
  moneda: Moneda[];
  q: string;
  fechaDesde: string;
  fechaHasta: string;
}

export interface Stats {
  porEstado: { estado: Estado; total: number }[];
  porPlataforma: { plataformaId: string; nombre: string; total: number }[];
  totalRegistros: number;
  totalContactado: number;
  porcentajeContactado: number;
}

export interface ImportResult {
  totalFilas: number;
  importados: number;
  errores: { fila: number; motivo: string }[];
}
