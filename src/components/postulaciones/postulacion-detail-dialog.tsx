"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
//import { Button } from "@/components/ui/button";
import {
  Dialog,
//  DialogClose,
  DialogContent,
//  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ESTADO_BADGE_CLASS, ESTADO_LABELS, MONEDA_LABELS } from "@/lib/labels";
import { formatFecha, formatRemuneracion } from "@/lib/format";
import type { Postulacion } from "@/lib/types";
import { cn } from "cn";

interface PostulacionDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  postulacion: Postulacion | null;
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1", className)}>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

export function PostulacionDetailDialog({ open, onOpenChange, postulacion }: PostulacionDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-full overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Detalle de postulación</DialogTitle>
        </DialogHeader>

        {postulacion && (
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Empresa">
              <span className="font-medium">{postulacion.empresa}</span>
            </Field>
            <Field label="Puesto">{postulacion.puesto || "—"}</Field>

            <Field label="Plataforma">{postulacion.plataforma.nombre}</Field>
            <Field label="Estado">
              <Badge className={cn("font-normal", ESTADO_BADGE_CLASS[postulacion.estado])}>
                {ESTADO_LABELS[postulacion.estado]}
              </Badge>
            </Field>

            <Field label="Fecha de Postulación">{formatFecha(postulacion.fechaPostulacion)}</Field>
            <Field label="URL Aviso">
              {postulacion.urlAviso ? (
                <a
                  href={postulacion.urlAviso}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-primary underline-offset-4 hover:underline"
                >
                  {postulacion.urlAviso}
                </a>
              ) : (
                "—"
              )}
            </Field>

            <Field label="CV Enviado">{postulacion.cv?.nombre ?? "—"}</Field>
            <Field label="Formato">
              {postulacion.formatos.length === 0 ? (
                "—"
              ) : (
                <span className="flex flex-wrap gap-1">
                  {postulacion.formatos.map((f) => (
                    <Badge key={f.formatoId} variant="secondary" className="font-normal">
                      {f.formato.nombre}
                    </Badge>
                  ))}
                </span>
              )}
            </Field>

            <Field label="Remuneración">
              {formatRemuneracion(postulacion.remuneracionBruta, postulacion.moneda)}
              {postulacion.remuneracionBruta !== null && postulacion.moneda
                ? ` (${MONEDA_LABELS[postulacion.moneda]})`
                : ""}
            </Field>
            <Field label="Contacto">{postulacion.contacto || "—"}</Field>

            <Field label="Fecha Contactado">{formatFecha(postulacion.fechaContactado)}</Field>
            <Field label="Última actualización">{formatFecha(postulacion.updatedAt)}</Field>

            <Field label="Observaciones" className="sm:col-span-2">
              <span className="whitespace-pre-wrap">{postulacion.observaciones || "—"}</span>
            </Field>
          </dl>
        )}

        {/*<DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cerrar</DialogClose>
        </DialogFooter>*/}
      </DialogContent>
    </Dialog>
  );
}
