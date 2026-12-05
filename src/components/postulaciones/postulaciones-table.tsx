"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ESTADO_BADGE_CLASS, ESTADO_LABELS } from "@/lib/labels";
import type { Postulacion } from "@/lib/types";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { cn } from "cn";

interface PostulacionesTableProps {
  postulaciones: Postulacion[];
  onEdit: (p: Postulacion) => void;
  onDelete: (p: Postulacion) => void;
}

const CURRENCY_LOCALE: Record<string, string> = { ARS: "es-AR", USD: "en-US", EUR: "de-DE" };

function formatRemuneracion(valor: number | null, moneda: string | null) {
  if (valor === null) return "—";
  if (!moneda) return valor.toLocaleString("es-AR");
  return new Intl.NumberFormat(CURRENCY_LOCALE[moneda] ?? "es-AR", { style: "currency", currency: moneda }).format(valor);
}

function formatFecha(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-AR", { timeZone: "UTC" });
}

export function PostulacionesTable({ postulaciones, onEdit, onDelete }: PostulacionesTableProps) {
  if (postulaciones.length === 0) {
    return (
      <div className="rounded-xl border bg-card py-16 text-center shadow-sm">
        <p className="text-sm text-muted-foreground">No hay postulaciones para mostrar.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
      <Table>
        <TableHeader className="bg-muted/40">
          <TableRow className="hover:bg-transparent">
            <TableHead>Plataforma</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Fecha Post.</TableHead>
            <TableHead>Empresa</TableHead>
            <TableHead>Puesto</TableHead>
            <TableHead>CV Enviado</TableHead>
            <TableHead>Formato</TableHead>
            <TableHead>Remuneración</TableHead>
            <TableHead>Contacto</TableHead>
            <TableHead>Fecha Contacto</TableHead>
            <TableHead>Observaciones</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {postulaciones.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="whitespace-nowrap">{p.plataforma.nombre}</TableCell>
              <TableCell>
                <Badge className={cn("font-normal", ESTADO_BADGE_CLASS[p.estado])}>{ESTADO_LABELS[p.estado]}</Badge>
              </TableCell>
              <TableCell className="whitespace-nowrap">{formatFecha(p.fechaPostulacion)}</TableCell>
              <TableCell className="whitespace-nowrap font-medium">{p.empresa}</TableCell>
              <TableCell className="whitespace-nowrap">{p.puesto || "—"}</TableCell>
              <TableCell className="whitespace-nowrap">{p.cv?.nombre ?? "—"}</TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {p.formatos.length === 0 && "—"}
                  {p.formatos.map((f) => (
                    <Badge key={f.formatoId} variant="secondary" className="font-normal">
                      {f.formato.nombre}
                    </Badge>
                  ))}
                </div>
              </TableCell>
              <TableCell className="whitespace-nowrap">{formatRemuneracion(p.remuneracionBruta, p.moneda)}</TableCell>
              <TableCell className="whitespace-nowrap">{p.contacto || "—"}</TableCell>
              <TableCell className="whitespace-nowrap">{formatFecha(p.fechaContactado)}</TableCell>
              <TableCell className="max-w-[12rem] truncate" title={p.observaciones ?? undefined}>
                {p.observaciones || "—"}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  {p.urlAviso && (
                    <a
                      href={p.urlAviso}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Abrir aviso"
                      className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "size-7")}
                    >
                      <ExternalLink className="size-3.5" />
                    </a>
                  )}
                  <Button size="icon" variant="ghost" className="size-7" onClick={() => onEdit(p)} aria-label="Editar">
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" className="size-7" onClick={() => onDelete(p)} aria-label="Eliminar">
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
