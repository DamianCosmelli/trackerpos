"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DatabaseBackup, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RestoreCard() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [safetyBackup, setSafetyBackup] = useState<string | null>(null);
  const router = useRouter();

  async function handleRestore() {
    if (!file) return;
    if (!window.confirm("Se reemplazarán los datos actuales por los del backup. ¿Continuar?")) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/admin/restore", { method: "POST", body: formData });
      const body = (await response.json().catch(() => ({}))) as { error?: string; safetyBackup?: string };
      if (!response.ok) throw new Error(body.error ?? "No se pudo restaurar el backup");

      setSafetyBackup(body.safetyBackup ?? null);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      toast.success("Backup restaurado");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo restaurar el backup");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        type="file"
        accept=".db,.sqlite,.sqlite3,application/vnd.sqlite3"
        className="hidden"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" onClick={() => inputRef.current?.click()} disabled={submitting}>
          <DatabaseBackup className="size-4" />
          Elegir backup
        </Button>
        {file && <span className="truncate text-xs text-muted-foreground">{file.name}</span>}
      </div>
      <Button type="button" onClick={handleRestore} disabled={!file || submitting}>
        {submitting && <Loader2 className="animate-spin" />}
        {submitting ? "Restaurando..." : "Restaurar backup"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Reemplaza postulaciones, plataformas, CVs, formatos y perfil. No cambia el usuario ni la contraseña.
      </p>
      {safetyBackup && (
        <p className="text-xs text-muted-foreground">
          Copia de seguridad previa guardada como <span className="font-medium">{safetyBackup}</span>.
        </p>
      )}
    </div>
  );
}
