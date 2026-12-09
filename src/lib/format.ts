const CURRENCY_LOCALE: Record<string, string> = { ARS: "es-AR", USD: "en-US", EUR: "de-DE" };

export function formatRemuneracion(valor: number | null, moneda: string | null) {
  if (valor === null) return "—";
  if (!moneda) return valor.toLocaleString("es-AR");
  if (!CURRENCY_LOCALE[moneda]) return `${valor.toLocaleString("es-AR")} ${moneda}`;
  return new Intl.NumberFormat(CURRENCY_LOCALE[moneda] ?? "es-AR", { style: "currency", currency: moneda }).format(valor);
}

export function formatFecha(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-AR", { timeZone: "UTC" });
}
