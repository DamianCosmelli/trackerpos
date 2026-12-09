"use client";

import { useEffect, useState } from "react";
import { Copy, Link2, Pencil, Check, X, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchPerfil, updatePerfil } from "@/lib/api-client";
import type { Perfil } from "@/lib/types";
import { toast } from "sonner";
import { cn } from "cn";

async function copy(value: string, label: string) {
  await navigator.clipboard.writeText(value);
  toast.success(`${label} copiado al portapapeles`);
}

export function PerfilBar({ className }: { className?: string }) {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [editing, setEditing] = useState(false);
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchPerfil().then((p) => {
      setPerfil(p);
      setLinkedinUrl(p.linkedinUrl ?? "");
      setPortfolioUrl(p.portfolioUrl ?? "");
    });
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      const updated = await updatePerfil({ linkedinUrl, portfolioUrl });
      setPerfil(updated);
      setEditing(false);
    } catch {
      toast.error("No se pudo guardar el perfil");
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setLinkedinUrl(perfil?.linkedinUrl ?? "");
    setPortfolioUrl(perfil?.portfolioUrl ?? "");
    setEditing(false);
  }

  if (!perfil) return null;

  if (editing) {
    return (
      <div className={cn("flex flex-wrap items-center justify-center gap-2 rounded-xl border bg-card p-3 shadow-sm", className)}>
        <Link2 className="size-4 shrink-0 text-muted-foreground" />
        <Input
          value={linkedinUrl}
          onChange={(e) => setLinkedinUrl(e.target.value)}
          placeholder="https://www.linkedin.com/in/tu-usuario"
          className="max-w-xs"
        />
        <Globe className="size-4 shrink-0 text-muted-foreground" />
        <Input
          value={portfolioUrl}
          onChange={(e) => setPortfolioUrl(e.target.value)}
          placeholder="https://tu-portfolio.com"
          className="max-w-xs"
        />
        <Button size="icon" variant="ghost" onClick={handleSave} disabled={saving} aria-label="Guardar">
          <Check className="size-4" />
        </Button>
        <Button size="icon" variant="ghost" onClick={handleCancel} disabled={saving} aria-label="Cancelar">
          <X className="size-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("grid grid-cols-1 items-center gap-3 rounded-xl border bg-card p-3 shadow-sm sm:grid-cols-[1fr_auto_1fr]", className)}>
      <div className="flex flex-wrap items-center justify-center gap-3 sm:col-start-2">
        <div className="flex items-center gap-1.5">
          <Link2 className="size-4 shrink-0 text-muted-foreground" />
          <span className="max-w-[16rem] truncate text-sm">{perfil.linkedinUrl || "Sin link de LinkedIn"}</span>
          {perfil.linkedinUrl && (
            <Button
              size="icon"
              variant="ghost"
              className="size-7"
              onClick={() => copy(perfil.linkedinUrl!, "Link de LinkedIn")}
              aria-label="Copiar link de LinkedIn"
            >
              <Copy className="size-3.5" />
            </Button>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <Globe className="size-4 shrink-0 text-muted-foreground" />
          <span className="max-w-[16rem] truncate text-sm">{perfil.portfolioUrl || "Sin link de portfolio"}</span>
          {perfil.portfolioUrl && (
            <Button
              size="icon"
              variant="ghost"
              className="size-7"
              onClick={() => copy(perfil.portfolioUrl!, "Link de portfolio")}
              aria-label="Copiar link de portfolio"
            >
              <Copy className="size-3.5" />
            </Button>
          )}
        </div>
      </div>
      <Button size="icon" variant="ghost" className="justify-self-end size-7 sm:col-start-3" onClick={() => setEditing(true)} aria-label="Editar">
        <Pencil className="size-3.5" />
      </Button>
    </div>
  );
}
