import type { Estado, Moneda } from "@/lib/types";

export const ESTADO_LABELS: Record<Estado, string> = {
  ENVIADO: "Enviado",
  EN_CURSO: "En Curso",
  RECHAZADO: "Rechazado",
  STANDBY: "StandBy",
};

export const ESTADO_OPTIONS = Object.keys(ESTADO_LABELS) as Estado[];

export const ESTADO_BADGE_CLASS: Record<Estado, string> = {
  ENVIADO: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  EN_CURSO: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  RECHAZADO: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  STANDBY: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300",
};

// Solid dot colors matching ESTADO_BADGE_CLASS's hue, used where a soft badge background
// would be too pale to read (e.g. small indicator dots in the filter dropdown).
export const ESTADO_DOT_CLASS: Record<Estado, string> = {
  ENVIADO: "bg-blue-500",
  EN_CURSO: "bg-amber-500",
  RECHAZADO: "bg-red-500",
  STANDBY: "bg-slate-400",
};

export const MONEDA_LABELS: Record<Moneda, string> = {
  ARS: "Pesos Arg.",
  USD: "Dólares",
  EUR: "Euros",
};

export const MONEDA_OPTIONS = Object.keys(MONEDA_LABELS) as Moneda[];
