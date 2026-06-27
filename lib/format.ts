export const MES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export const ABR = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

export const CURRENCY = "L";

/** Formatea un monto como moneda (Lempira). */
export function money(n: number, d = 2): string {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  return `${CURRENCY} ${v.toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  })}`;
}

/** Formatea una fracción (0..1) como porcentaje. */
export function pct(n: number, d = 1): string {
  return `${(n * 100).toFixed(d)}%`;
}

/** ID corto y único para los movimientos. */
export function uid(): string {
  return (
    Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4)
  );
}

/** Periodo "YYYY-MM" de una fecha "YYYY-MM-DD". */
export const periodOf = (f: string) => f.slice(0, 7);

/** Etiqueta legible de un periodo, ej. "Junio 2025". */
export function labelOf(p: string): string {
  const [y, m] = p.split("-");
  return `${MES[Number(m) - 1] ?? ""} ${y}`;
}

/** Fecha "YYYY-MM-DD" → "DD/MM/YYYY". */
export const fmtDate = (f: string) => f.split("-").reverse().join("/");

/** Fecha de hoy en formato YYYY-MM-DD (zona horaria local). */
export function todayISO(): string {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
