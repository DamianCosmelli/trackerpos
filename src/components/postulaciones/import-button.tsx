"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { importExcel } from "@/lib/api-client";
import { Upload } from "lucide-react";

interface ImportButtonProps {
  onImported?: () => void;
}

export function ImportButton({ onImported }: ImportButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImporting(true);
    try {
      const result = await importExcel(file);
      if (result.importados > 0) {
        toast.success(`${result.importados} postulaciones importadas`);
        onImported?.();
      }
      if (result.errores.length > 0) {
        toast.warning(`${result.errores.length} filas con errores`, {
          description: result.errores
            .slice(0, 5)
            .map((e) => `Fila ${e.fila}: ${e.motivo}`)
            .join("\n"),
        });
      }
      if (result.importados === 0 && result.errores.length === 0) {
        toast.info("El archivo no tenía filas para importar");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo importar el archivo");
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      <input ref={inputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFileChange} />
      <Button type="button" variant="secondary" disabled={importing} onClick={() => inputRef.current?.click()}>
        <Upload className="size-4" />
        {importing ? "Importando..." : "Importar Excel"}
      </Button>
    </>
  );
}
