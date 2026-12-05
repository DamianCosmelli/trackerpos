"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ESTADO_BADGE_CLASS, ESTADO_LABELS } from "@/lib/labels";
import { formatFecha, formatRemuneracion } from "@/lib/format";
import type { Catalogo, Estado, Postulacion } from "@/lib/types";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { cn } from "cn";

interface PostulacionesTableProps {
  postulaciones: Postulacion[];
  onEdit: (p: Postulacion) => void;
  onDelete: (p: Postulacion) => void;
  onRowClick: (p: Postulacion) => void;
  onChangeEstado: (p: Postulacion, estado: Estado) => void;
  estados: Catalogo[];
}

export function PostulacionesTable({
  postulaciones,
  onEdit,
  onDelete,
  onRowClick,
  onChangeEstado,
  estados,
}: PostulacionesTableProps) {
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
            {/*<TableHead>Contacto</TableHead>*/}
            <TableHead>Fecha Contacto</TableHead>
            {/*<TableHead>Observaciones</TableHead>*/}
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {postulaciones.map((p) => (
            <TableRow key={p.id} onClick={() => onRowClick(p)} className="cursor-pointer">
              <TableCell className="whitespace-nowrap">{p.plataforma.nombre}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <Select value={p.estado} onValueChange={(v) => onChangeEstado(p, v as Estado)}>
                  <SelectTrigger
                    size="sm"
                    aria-label="Cambiar estado"
                    className={cn(
                      "h-6 gap-1 rounded-full border-transparent px-2 text-xs font-medium focus-visible:ring-2",
                      ESTADO_BADGE_CLASS[p.estado] ?? "bg-slate-100 text-slate-800",
                    )}
                  >
                    <SelectValue>{(v: string) => ESTADO_LABELS[v as Estado] ?? v}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {estados.map((e) => (
                      <SelectItem key={e.id} value={e.codigo ?? e.nombre}>
                        {ESTADO_LABELS[(e.codigo ?? e.nombre) as keyof typeof ESTADO_LABELS] ?? e.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
              {/*<TableCell className="whitespace-nowrap">{p.contacto || "—"}</TableCell>*/}
              <TableCell className="whitespace-nowrap">{formatFecha(p.fechaContactado)}</TableCell>
              {/*<TableCell className="max-w-[12rem] truncate" title={p.observaciones ?? undefined}>
                {p.observaciones || "—"}
              </TableCell>*/}
              <TableCell className="text-right">
                <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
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
