"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MultiSelectFilter } from "@/components/postulaciones/multi-select-filter";
import { ESTADO_DOT_CLASS, ESTADO_LABELS, ESTADO_OPTIONS, MONEDA_LABELS, MONEDA_OPTIONS } from "@/lib/labels";
import type { Catalogo, PostulacionFilters } from "@/lib/types";
import { X } from "lucide-react";
import { cn } from "cn";

interface FiltersBarProps {
  filters: PostulacionFilters;
  onChange: (filters: PostulacionFilters) => void;
  plataformas: Catalogo[];
  cvs: Catalogo[];
  className?: string;
}

const EMPTY_FILTERS: PostulacionFilters = {
  estado: [],
  plataformaId: [],
  cvId: [],
  moneda: [],
  q: "",
  fechaDesde: "",
  fechaHasta: "",
};

export function FiltersBar({ filters, onChange, plataformas, cvs, className }: FiltersBarProps) {
  const hasActiveFilters =
    filters.estado.length > 0 ||
    filters.plataformaId.length > 0 ||
    filters.cvId.length > 0 ||
    filters.moneda.length > 0 ||
    filters.q.trim() !== "" ||
    filters.fechaDesde !== "" ||
    filters.fechaHasta !== "";

  return (
    <div className={cn("flex min-w-0 flex-1 flex-wrap items-center gap-2", className)}>
      <Input
        placeholder="Buscar por empresa, puesto o contacto..."
        value={filters.q}
        onChange={(e) => onChange({ ...filters, q: e.target.value })}
        className="w-44 shrink"
      />
      <MultiSelectFilter
        label="Estado"
        options={ESTADO_OPTIONS.map((e) => ({ value: e, label: ESTADO_LABELS[e], dotClassName: ESTADO_DOT_CLASS[e] }))}
        selected={filters.estado}
        onChange={(values) => onChange({ ...filters, estado: values as PostulacionFilters["estado"] })}
      />
      <MultiSelectFilter
        label="Plataforma"
        options={plataformas.map((p) => ({ value: p.id, label: p.nombre }))}
        selected={filters.plataformaId}
        onChange={(values) => onChange({ ...filters, plataformaId: values })}
      />
      <MultiSelectFilter
        label="CV Enviado"
        options={cvs.map((c) => ({ value: c.id, label: c.nombre }))}
        selected={filters.cvId}
        onChange={(values) => onChange({ ...filters, cvId: values })}
      />
      <MultiSelectFilter
        label="Moneda"
        options={MONEDA_OPTIONS.map((m) => ({ value: m, label: MONEDA_LABELS[m] }))}
        selected={filters.moneda}
        onChange={(values) => onChange({ ...filters, moneda: values as PostulacionFilters["moneda"] })}
      />
      <div className="flex items-center gap-1 text-sm text-muted-foreground">
        <span>Desde</span>
        <Input
          type="date"
          value={filters.fechaDesde}
          onChange={(e) => onChange({ ...filters, fechaDesde: e.target.value })}
          className="w-32"
        />
        <span>Hasta</span>
        <Input
          type="date"
          value={filters.fechaHasta}
          onChange={(e) => onChange({ ...filters, fechaHasta: e.target.value })}
          className="w-32"
        />
      </div>
      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={() => onChange(EMPTY_FILTERS)}>
          <X className="size-3.5" />
          Limpiar filtros
        </Button>
      )}
    </div>
  );
}
