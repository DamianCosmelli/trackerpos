import { Download, Upload } from "lucide-react";
import { cn } from "cn";
import { ImportButton } from "@/components/postulaciones/import-button";
import { RestoreCard } from "@/components/admin/restore-card";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Administración</h1>
        <p className="text-sm text-muted-foreground">
          Importación, exportación y respaldos de la base de datos.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Importar desde Excel</CardTitle>
            <CardDescription>
              Carga un archivo con el formato histórico de postulaciones. Las filas con errores se informan sin
              interrumpir la importación.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ImportButton />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Exportar a Excel</CardTitle>
            <CardDescription>
              Descarga todas las postulaciones en un archivo que puede volver a importarse.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <a
              href="/api/admin/export"
              download
              className={cn(buttonVariants({ variant: "secondary" }))}
            >
              <Download className="size-4" />
              Descargar Excel
            </a>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Backup de la base</CardTitle>
            <CardDescription>
              Descarga una copia consistente de la base SQLite con todos los datos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <a href="/api/admin/backup" download className={cn(buttonVariants({ variant: "secondary" }))}>
              <Upload className="size-4" />
              Descargar backup
            </a>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Restaurar backup</CardTitle>
            <CardDescription>
              Reemplaza los datos actuales por los de un backup descargado previamente.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RestoreCard />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
