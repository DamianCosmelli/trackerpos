import { z } from "zod";

export const estadoValues = ["ENVIADO", "EN_CURSO", "RECHAZADO", "STANDBY"] as const;
export const monedaValues = ["ARS", "USD", "EUR"] as const;

export const catalogoNombreSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio").max(100),
});

export const postulacionInputSchema = z.object({
  plataformaId: z.string().min(1, "La plataforma es obligatoria"),
  estado: z.enum(estadoValues),
  fechaPostulacion: z.coerce.date(),
  empresa: z.string().trim().min(1, "La empresa es obligatoria").max(200),
  puesto: z.string().trim().max(200).optional().or(z.literal("")),
  urlAviso: z.string().trim().max(2000).optional().or(z.literal("")),
  cvId: z.string().optional().nullable(),
  formatoIds: z.array(z.string()).optional().default([]),
  remuneracionBruta: z.coerce.number().max(99999999, "La remuneración bruta no puede superar 99.999.999").optional().nullable(),
  moneda: z.enum(monedaValues).optional().nullable(),
  contacto: z.string().trim().max(200).optional().or(z.literal("")),
  fechaContactado: z.coerce.date().optional().nullable(),
  observaciones: z.string().trim().max(5000).optional().or(z.literal("")),
});

export type PostulacionInput = z.infer<typeof postulacionInputSchema>;

export const perfilInputSchema = z.object({
  linkedinUrl: z.string().trim().max(500).optional().or(z.literal("")),
  portfolioUrl: z.string().trim().max(500).optional().or(z.literal("")),
});

export const postulacionFiltersSchema = z.object({
  estado: z.array(z.enum(estadoValues)).optional(),
  plataformaId: z.array(z.string()).optional(),
  cvId: z.array(z.string()).optional(),
  moneda: z.array(z.enum(monedaValues)).optional(),
  q: z.string().trim().optional(),
  fechaDesde: z.coerce.date().optional(),
  fechaHasta: z.coerce.date().optional(),
});

export type PostulacionFilters = z.infer<typeof postulacionFiltersSchema>;

export const loginSchema = z.object({
  username: z.string().trim().min(1, "El usuario es obligatorio").max(64),
  password: z.string().min(1, "La contraseña es obligatoria").max(200),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "La contraseña actual es obligatoria").max(200),
    newPassword: z
      .string()
      .min(8, "La nueva contraseña debe tener al menos 8 caracteres")
      .max(200, "La nueva contraseña es demasiado larga"),
    confirmPassword: z.string().min(1, "Confirmá la nueva contraseña").max(200),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas nuevas no coinciden",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "La nueva contraseña debe ser distinta de la actual",
    path: ["newPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
