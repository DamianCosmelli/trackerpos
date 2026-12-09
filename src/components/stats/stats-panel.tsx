"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartConfig, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { ESTADO_LABELS } from "@/lib/labels";
import { fetchStats } from "@/lib/api-client";
import type { Stats } from "@/lib/types";

const ESTADO_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];
const PLATAFORMA_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

const plataformaChartConfig = {
  total: { label: "Postulaciones", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function StatsPanel() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetchStats().then(setStats);
  }, []);

  if (!stats) return <p className="py-10 text-center text-sm text-muted-foreground">Cargando...</p>;

  const estadoChartConfig = Object.fromEntries(
    stats.porEstado.map((e, i) => [e.estado, { label: ESTADO_LABELS[e.estado], color: ESTADO_COLORS[i % ESTADO_COLORS.length] }]),
  ) satisfies ChartConfig;

  const estadoData = stats.porEstado.map((e) => ({ estado: e.estado, label: ESTADO_LABELS[e.estado], total: e.total }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="text-center">
            <CardDescription>Total de registros</CardDescription>
            <CardTitle className="text-3xl">{stats.totalRegistros}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="text-center">
            <CardDescription>Total contactado</CardDescription>
            <CardTitle className="text-3xl">{stats.totalContactado}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="text-center">
            <CardDescription>% contactado</CardDescription>
            <CardTitle className="text-3xl">{stats.porcentajeContactado.toFixed(1)}%</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recuento por estado</CardTitle>
          </CardHeader>
          <CardContent>
            {estadoData.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin datos.</p>
            ) : (
              <ChartContainer config={estadoChartConfig} className="mx-auto aspect-square max-h-72">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey="estado" hideLabel />} />
                  <Pie data={estadoData} dataKey="total" nameKey="estado" innerRadius={50}>
                    {estadoData.map((entry, index) => (
                      <Cell key={entry.estado} fill={ESTADO_COLORS[index % ESTADO_COLORS.length]} />
                    ))}
                  </Pie>
                  <ChartLegend content={<ChartLegendContent nameKey="estado" />} />
                </PieChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recuento por plataforma</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.porPlataforma.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin datos.</p>
            ) : (
              <ChartContainer config={plataformaChartConfig} className="max-h-72 w-full">
                <BarChart data={stats.porPlataforma} margin={{ left: 44, right: 8, bottom: 8 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="nombre"
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                    angle={-35}
                    height={64}
                    textAnchor="end"
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="total" radius={4}>
                    {stats.porPlataforma.map((entry, index) => (
                      <Cell key={entry.plataformaId} fill={PLATAFORMA_COLORS[index % PLATAFORMA_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
