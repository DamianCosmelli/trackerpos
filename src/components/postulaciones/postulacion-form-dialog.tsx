"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreatableCombobox } from "@/components/postulaciones/creatable-combobox";
import { CreatableMultiCombobox } from "@/components/postulaciones/creatable-multi-combobox";
import { createCv, createEmpresa, createFormato, createPlataforma, createPostulacion, updatePostulacion } from "@/lib/api-client";
import { ESTADO_LABELS, MONEDA_LABELS } from "@/lib/labels";
import type { Catalogo, Postulacion, PostulacionFormValues } from "@/lib/types";

const EMPTY_FORM: PostulacionFormValues = {
  plataformaId: "",
  estado: "ENVIADO",
  fechaPostulacion: "",
  empresaId: "",
  puesto: "",
  urlAviso: "",
  cvId: null,
  formatoIds: [],
  remuneracionBruta: "",
  moneda: "",
  contacto: "",
  fechaContactado: "",
  observaciones: "",
};

function toFormValues(p: Postulacion): PostulacionFormValues {
  return {
    plataformaId: p.plataformaId,
    estado: p.estado,
    fechaPostulacion: p.fechaPostulacion.slice(0, 10),
    empresaId: p.empresaId,
    puesto: p.puesto,
    urlAviso: p.urlAviso ?? "",
    cvId: p.cvId,
    formatoIds: p.formatos.map((f) => f.formatoId),
    remuneracionBruta: p.remuneracionBruta?.toString() ?? "",
    moneda: p.moneda ?? "",
    contacto: p.contacto ?? "",
    fechaContactado: p.fechaContactado ? p.fechaContactado.slice(0, 10) : "",
    observaciones: p.observaciones ?? "",
  };
}

interface PostulacionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  postulacion: Postulacion | null;
  plataformas: Catalogo[];
  cvs: Catalogo[];
  formatos: Catalogo[];
  empresas: Catalogo[];
  estados: Catalogo[];
  monedas: Catalogo[];
  onPlataformasChange: (items: Catalogo[]) => void;
  onCvsChange: (items: Catalogo[]) => void;
  onFormatosChange: (items: Catalogo[]) => void;
  onEmpresasChange: (items: Catalogo[]) => void;
  onSaved: () => void;
}

export function PostulacionFormDialog({ open, onOpenChange, postulacion, ...rest }: PostulacionFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-full overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>{postulacion ? "Editar postulación" : "Nueva postulación"}</DialogTitle>
        </DialogHeader>
        {/* key forces a fresh form state whenever the dialog (re)opens or switches target */}
        <PostulacionFormFields key={open ? (postulacion?.id ?? "new") : "closed"} postulacion={postulacion} onOpenChange={onOpenChange} {...rest} />
      </DialogContent>
    </Dialog>
  );
}

interface PostulacionFormFieldsProps {
  postulacion: Postulacion | null;
  plataformas: Catalogo[];
  cvs: Catalogo[];
  formatos: Catalogo[];
  empresas: Catalogo[];
  estados: Catalogo[];
  monedas: Catalogo[];
  onPlataformasChange: (items: Catalogo[]) => void;
  onCvsChange: (items: Catalogo[]) => void;
  onFormatosChange: (items: Catalogo[]) => void;
  onEmpresasChange: (items: Catalogo[]) => void;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

function PostulacionFormFields({
  postulacion,
  plataformas,
  cvs,
  formatos,
  empresas,
  estados,
  monedas,
  onPlataformasChange,
  onCvsChange,
  onFormatosChange,
  onEmpresasChange,
  onOpenChange,
  onSaved,
}: PostulacionFormFieldsProps) {
  const [values, setValues] = useState<PostulacionFormValues>(() => (postulacion ? toFormValues(postulacion) : EMPTY_FORM));
  const [saving, setSaving] = useState(false);

  async function handleCreatePlataforma(nombre: string) {
    const created = await createPlataforma(nombre);
    onPlataformasChange([...plataformas, created]);
    return created;
  }

  async function handleCreateCv(nombre: string) {
    const created = await createCv(nombre);
    onCvsChange([...cvs, created]);
    return created;
  }

  async function handleCreateFormato(nombre: string) {
    const created = await createFormato(nombre);
    onFormatosChange([...formatos, created]);
    return created;
  }

  async function handleCreateEmpresa(nombre: string) {
    const created = await createEmpresa(nombre);
    onEmpresasChange([...empresas, created]);
    return created;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!values.plataformaId) return toast.error("Elegí una plataforma");
    if (!values.fechaPostulacion) return toast.error("Elegí la fecha de postulación");
    if (!values.empresaId) return toast.error("La empresa es obligatoria");
    if (values.remuneracionBruta && Number(values.remuneracionBruta) > 99999999) {
      return toast.error("La remuneración bruta no puede superar 99.999.999");
    }

    setSaving(true);
    try {
      if (postulacion) {
        await updatePostulacion(postulacion.id, values);
      } else {
        await createPostulacion(values);
      }
      onSaved();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar la postulación");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      <div className="space-y-1.5">
        <Label>Plataforma *</Label>
        <CreatableCombobox
          items={plataformas}
          value={values.plataformaId}
          onChange={(id) => setValues((v) => ({ ...v, plataformaId: id }))}
          onCreate={handleCreatePlataforma}
          placeholder="Buscar o crear plataforma..."
        />
      </div>

      <div className="space-y-1.5">
        <Label>Estado *</Label>
        <Select value={values.estado} onValueChange={(v) => setValues((s) => ({ ...s, estado: v as typeof s.estado }))}>
          <SelectTrigger className="w-full">
            <SelectValue>{(v: string) => ESTADO_LABELS[v as keyof typeof ESTADO_LABELS] ?? v}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {estados.map((e) => (
              <SelectItem key={e.id} value={e.codigo ?? e.nombre}>
                {ESTADO_LABELS[(e.codigo ?? e.nombre) as keyof typeof ESTADO_LABELS] ?? e.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="fechaPostulacion">Fecha de Postulación *</Label>
        <Input
          id="fechaPostulacion"
          type="date"
          value={values.fechaPostulacion}
          onChange={(e) => setValues((v) => ({ ...v, fechaPostulacion: e.target.value }))}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="empresa">Empresa *</Label>
        <CreatableCombobox
          items={empresas}
          value={values.empresaId}
          onChange={(id) => setValues((v) => ({ ...v, empresaId: id }))}
          onCreate={handleCreateEmpresa}
          placeholder="Buscar o crear empresa..."
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="puesto">Puesto</Label>
        <Input id="puesto" value={values.puesto} onChange={(e) => setValues((v) => ({ ...v, puesto: e.target.value }))} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="urlAviso">URL Aviso</Label>
        <Input id="urlAviso" value={values.urlAviso} onChange={(e) => setValues((v) => ({ ...v, urlAviso: e.target.value }))} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="remuneracionBruta">Remuneración Bruta</Label>
        <Input
          id="remuneracionBruta"
          type="number"
          step="any"
          max={99999999}
          value={values.remuneracionBruta}
          onChange={(e) => setValues((v) => ({ ...v, remuneracionBruta: e.target.value }))}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Moneda</Label>
        <Select
          value={values.moneda || "__none__"}
          onValueChange={(v) => setValues((s) => ({ ...s, moneda: v === "__none__" ? "" : (v as typeof s.moneda) }))}
        >
          <SelectTrigger className="w-full">
            <SelectValue>
              {(v: string) => (v === "__none__" ? "Sin especificar" : (MONEDA_LABELS[v as keyof typeof MONEDA_LABELS] ?? v))}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">Sin especificar</SelectItem>
            {monedas.map((m) => (
              <SelectItem key={m.id} value={m.codigo ?? m.nombre}>
                {MONEDA_LABELS[(m.codigo ?? m.nombre) as keyof typeof MONEDA_LABELS] ?? m.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label>CV Enviado</Label>
        <CreatableCombobox
          items={cvs}
          value={values.cvId}
          onChange={(id) => setValues((v) => ({ ...v, cvId: id }))}
          onCreate={handleCreateCv}
          placeholder="Buscar o crear CV..."
          emptyLabel="Sin especificar"
        />
      </div>

      <div className="space-y-1.5">
        <Label>Formato de Postulación</Label>
        <CreatableMultiCombobox
          items={formatos}
          value={values.formatoIds}
          onChange={(ids) => setValues((v) => ({ ...v, formatoIds: ids }))}
          onCreate={handleCreateFormato}
          placeholder="Seleccionar formatos..."
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contacto">Contacto</Label>
        <Input id="contacto" value={values.contacto} onChange={(e) => setValues((v) => ({ ...v, contacto: e.target.value }))} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="fechaContactado">Fecha Contactado</Label>
        <Input
          id="fechaContactado"
          type="date"
          value={values.fechaContactado}
          onChange={(e) => setValues((v) => ({ ...v, fechaContactado: e.target.value }))}
        />
      </div>

      <div className="col-span-full space-y-1.5">
        <Label htmlFor="observaciones">Observaciones</Label>
        <Textarea
          id="observaciones"
          rows={2}
          value={values.observaciones}
          onChange={(e) => setValues((v) => ({ ...v, observaciones: e.target.value }))}
        />
      </div>

      <DialogFooter className="col-span-full">
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Cancelar
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Guardando..." : "Guardar"}
        </Button>
      </DialogFooter>
    </form>
  );
}
