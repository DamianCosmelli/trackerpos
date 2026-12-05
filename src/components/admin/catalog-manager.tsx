"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createCatalog, deleteCatalog, fetchCatalog, updateCatalog } from "@/lib/api-client";
import type { Catalogo } from "@/lib/types";

interface CatalogManagerProps {
  title: string;
  endpoint: string;
}

export function CatalogManager({ title, endpoint }: CatalogManagerProps) {
  const [items, setItems] = useState<Catalogo[]>([]);
  const [nombre, setNombre] = useState("");
  const [editing, setEditing] = useState<Catalogo | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Catalogo | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function reload() {
    setLoading(true);
    try {
      setItems(await fetchCatalog(endpoint));
    } catch {
      toast.error(`No se pudo cargar ${title.toLowerCase()}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchCatalog(endpoint)
      .then(setItems)
      .catch(() => toast.error(`No se pudo cargar ${title.toLowerCase()}`))
      .finally(() => setLoading(false));
  }, [endpoint, title]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!nombre.trim()) return toast.error("El nombre es obligatorio");
    try {
      if (editing) {
        await updateCatalog(endpoint, editing.id, nombre);
        toast.success("Registro actualizado");
      } else {
        await createCatalog(endpoint, nombre);
        toast.success("Registro creado");
      }
      setNombre("");
      setEditing(null);
      await reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar el registro");
    }
  }

  async function handleDelete(item: Catalogo) {
    setDeleting(true);
    try {
      await deleteCatalog(endpoint, item.id);
      toast.success("Registro eliminado");
      setDeleteTarget(null);
      await reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo eliminar el registro");
    } finally {
      setDeleting(false);
    }
  }

  function startEdit(item: Catalogo) {
    setEditing(item);
    setNombre(item.nombre);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            placeholder={`Nombre de ${title.toLowerCase()}`}
          />
          <Button type="submit" className="shrink-0">
            {editing ? <Pencil className="size-4" /> : <Plus className="size-4" />}
            {editing ? "Modificar" : "Crear"}
          </Button>
          {editing && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEditing(null);
                setNombre("");
              }}
            >
              Cancelar
            </Button>
          )}
        </form>
        {loading ? (
          <p className="text-sm text-muted-foreground">Cargando...</p>
        ) : (
          <div className="divide-y rounded-lg border">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="min-w-0 truncate text-sm">{item.nombre}</span>
                <div className="flex shrink-0 gap-1">
                  <Button type="button" variant="ghost" size="sm" onClick={() => startEdit(item)}>
                    <Pencil className="size-4" />
                    Modificar
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteTarget(item)}>
                    <Trash2 className="size-4" />
                    Eliminar
                  </Button>
                </div>
              </div>
            ))}
            {items.length === 0 && <p className="p-3 text-sm text-muted-foreground">Sin registros.</p>}
          </div>
        )}
      </CardContent>
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <DialogContent showCloseButton={!deleting} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Eliminar {title.toLowerCase()}</DialogTitle> 
          </DialogHeader>
            <DialogDescription className="text-sm text-muted-foreground text-center">
              Vas a eliminar <br></br><span className="font-bold text-foreground">{deleteTarget?.nombre}</span>.
              <br></br>Esta acción no se puede deshacer.
            </DialogDescription>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting || !deleteTarget}
              onClick={() => {
                if (deleteTarget) void handleDelete(deleteTarget);
              }}
            >
              {deleting ? "Eliminando..." : "Eliminar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
