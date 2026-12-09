import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const [porEstadoRaw, porPlataformaRaw, plataformas, estados, totalRegistros, totalContactado] = await Promise.all([
    prisma.postulacion.groupBy({ by: ["estadoId"], _count: { _all: true } }),
    prisma.postulacion.groupBy({ by: ["plataformaId"], _count: { _all: true } }),
    prisma.plataforma.findMany(),
    prisma.estado.findMany(),
    prisma.postulacion.count(),
    prisma.postulacion.count({ where: { fechaContactado: { not: null } } }),
  ]);

  const nombrePorPlataformaId = new Map(plataformas.map((p) => [p.id, p.nombre]));
  const codigoPorEstadoId = new Map(estados.map((e) => [e.id, e.codigo]));

  const porPlataforma = porPlataformaRaw.map((p) => ({
    plataformaId: p.plataformaId,
    nombre: nombrePorPlataformaId.get(p.plataformaId) ?? "Desconocida",
    total: p._count._all,
  }));

  return NextResponse.json({
    porEstado: porEstadoRaw.map((e) => ({
      estado: codigoPorEstadoId.get(e.estadoId) as "ENVIADO" | "EN_CURSO" | "RECHAZADO" | "STANDBY",
      total: e._count._all,
    })),
    porPlataforma,
    totalRegistros,
    totalContactado,
    porcentajeContactado: totalRegistros === 0 ? 0 : (totalContactado / totalRegistros) * 100,
  });
}
