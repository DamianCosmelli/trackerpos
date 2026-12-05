"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MultiSelectFilter } from "@/components/postulaciones/multi-select-filter";
import { ESTADO_DOT_CLASS, ESTADO_LABELS, MONEDA_LABELS } from "@/lib/labels";
import type { Catalogo, PostulacionFilters } from "@/lib/types";
import { X } from "lucide-react";
import { cn } from "cn";

interface FiltersBarProps {
  filters: PostulacionFilters;
  onChange: (filters: PostulacionFilters) => void;
  plataformas: Catalogo[];
  cvs: Catalogo[];
  estados: Catalogo[];
  monedas: Catalogo[];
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

export function FiltersBar({ filters, onChange, plataformas, cvs, estados, monedas, className }: FiltersBarProps) {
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
        options={estados.map((e) => ({
          value: e.codigo ?? e.nombre,
          label: ESTADO_LABELS[(e.codigo ?? e.nombre) as keyof typeof ESTADO_LABELS] ?? e.nombre,
          dotClassName: ESTADO_DOT_CLASS[(e.codigo ?? e.nombre) as keyof typeof ESTADO_DOT_CLASS],
        }))}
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
        options={monedas.map((m) => ({
          value: m.codigo ?? m.nombre,
          label: MONEDA_LABELS[(m.codigo ?? m.nombre) as keyof typeof MONEDA_LABELS] ?? m.nombre,
        }))}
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
