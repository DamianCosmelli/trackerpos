"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PerfilBar } from "@/components/perfil-bar";
import { FiltersBar } from "@/components/postulaciones/filters-bar";
import { PostulacionesTable } from "@/components/postulaciones/postulaciones-table";
import { PostulacionDetailDialog } from "@/components/postulaciones/postulacion-detail-dialog";
import { PostulacionFormDialog } from "@/components/postulaciones/postulacion-form-dialog";
import {
  deletePostulacion,
  fetchCvs,
  fetchEmpresas,
  fetchEstados,
  fetchMonedas,
  fetchFormatos,
  fetchPlataformas,
  fetchPostulaciones,
  updateEstado,
} from "@/lib/api-client";
import type { Catalogo, Estado, Postulacion, PostulacionFilters } from "@/lib/types";
import { Plus } from "lucide-react";

const EMPTY_FILTERS: PostulacionFilters = {
  estado: [],
  plataformaId: [],
  cvId: [],
  moneda: [],
  q: "",
  fechaDesde: "",
  fechaHasta: "",
};

export function PostulacionesView() {
  const [postulaciones, setPostulaciones] = useState<Postulacion[]>([]);
  const [plataformas, setPlataformas] = useState<Catalogo[]>([]);
  const [cvs, setCvs] = useState<Catalogo[]>([]);
  const [formatos, setFormatos] = useState<Catalogo[]>([]);
  const [empresas, setEmpresas] = useState<Catalogo[]>([]);
  const [estados, setEstados] = useState<Catalogo[]>([]);
  const [monedas, setMonedas] = useState<Catalogo[]>([]);
  const [filters, setFilters] = useState<PostulacionFilters>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Postulacion | null>(null);
  const [detail, setDetail] = useState<Postulacion | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    Promise.all([fetchPlataformas(), fetchCvs(), fetchFormatos(), fetchEmpresas(), fetchEstados(), fetchMonedas()]).then(([p, c, f, e, es, m]) => {
      setPlataformas(p);
      setCvs(c);
      setFormatos(f);
      setEmpresas(e);
      setEstados(es);
      setMonedas(m);
    });
  }, []);

  async function reload() {
    setLoading(true);
    try {
      const data = await fetchPostulaciones(filters);
      setPostulaciones(data);
    } catch {
      toast.error("No se pudieron cargar las postulaciones");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timeout = setTimeout(reload, 250);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(p: Postulacion) {
    setEditing(p);
    setDialogOpen(true);
  }

  function openDetail(p: Postulacion) {
    setDetail(p);
    setDetailOpen(true);
  }

  async function handleChangeEstado(p: Postulacion, estado: Estado) {
    const previo = p.estado;
    setPostulaciones((list) => list.map((x) => (x.id === p.id ? { ...x, estado } : x)));
    try {
      await updateEstado(p.id, estado);
    } catch {
      setPostulaciones((list) => list.map((x) => (x.id === p.id ? { ...x, estado: previo } : x)));
      toast.error("No se pudo cambiar el estado");
    }
  }

  async function handleDelete(p: Postulacion) {
    if (!window.confirm(`¿Eliminar la postulación a "${p.empresa}"?`)) return;
    try {
      await deletePostulacion(p.id);
      toast.success("Postulación eliminada");
      reload();
    } catch {
      toast.error("No se pudo eliminar la postulación");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-stretch gap-2">
        <PerfilBar className="flex-1" />
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 shadow-sm">
        <FiltersBar
          filters={filters}
          onChange={setFilters}
          plataformas={plataformas}
          cvs={cvs}
          estados={estados}
          monedas={monedas}
        />
        <Button onClick={openCreate} className="ml-auto">
          <Plus className="size-4" />
          Nueva postulación
        </Button>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Cargando...</p>
      ) : (
        <PostulacionesTable
          postulaciones={postulaciones}
          onEdit={openEdit}
          onDelete={handleDelete}
          onRowClick={openDetail}
          onChangeEstado={handleChangeEstado}
          estados={estados}
        />
      )}

      <PostulacionDetailDialog open={detailOpen} onOpenChange={setDetailOpen} postulacion={detail} />

      <PostulacionFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        postulacion={editing}
        plataformas={plataformas}
        cvs={cvs}
        formatos={formatos}
        empresas={empresas}
        estados={estados}
        monedas={monedas}
        onPlataformasChange={setPlataformas}
        onCvsChange={setCvs}
        onFormatosChange={setFormatos}
        onEmpresasChange={setEmpresas}
        onSaved={reload}
      />
    </div>
  );
}
