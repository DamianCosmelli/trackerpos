import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [porEstado, porPlataformaRaw, plataformas, totalRegistros, totalContactado] = await Promise.all([
    prisma.postulacion.groupBy({ by: ["estado"], _count: { _all: true } }),
    prisma.postulacion.groupBy({ by: ["plataformaId"], _count: { _all: true } }),
    prisma.plataforma.findMany(),
    prisma.postulacion.count(),
    prisma.postulacion.count({ where: { fechaContactado: { not: null } } }),
  ]);

  const nombrePorPlataformaId = new Map(plataformas.map((p) => [p.id, p.nombre]));

  const porPlataforma = porPlataformaRaw.map((p) => ({
    plataformaId: p.plataformaId,
    nombre: nombrePorPlataformaId.get(p.plataformaId) ?? "Desconocida",
    total: p._count._all,
  }));

  return NextResponse.json({
    porEstado: porEstado.map((e) => ({ estado: e.estado, total: e._count._all })),
    porPlataforma,
    totalRegistros,
    totalContactado,
    porcentajeContactado: totalRegistros === 0 ? 0 : (totalContactado / totalRegistros) * 100,
  });
}
