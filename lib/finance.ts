import type { FinanceData, Nature } from "./types";
import { periodOf, ABR } from "./format";

/** Naturaleza (Ingreso/Gasto) de un tipo por su nombre. */
export function natOf(tipos: FinanceData["tipos"], name: string): Nature {
  return tipos.find((x) => x.n === name)?.nat ?? "Gasto";
}

/** Lista ordenada de periodos "YYYY-MM" presentes en los movimientos. */
export function listPeriods(tx: FinanceData["tx"]): string[] {
  return Array.from(new Set(tx.map((t) => periodOf(t.f)))).sort();
}

export interface Computed {
  ing: number;
  gas: number;
  aho: number;
  /** % de ahorro (0..1) */
  pc: number;
  /** Gastos agrupados por tipo */
  byTipo: Record<string, number>;
  /** Gastos agrupados por categoría */
  cats: Record<string, number>;
  count: number;
}

/** Calcula los totales de un periodo. */
export function compute(
  data: Pick<FinanceData, "tx" | "tipos">,
  period: string | null,
): Computed {
  const res: Computed = {
    ing: 0,
    gas: 0,
    aho: 0,
    pc: 0,
    byTipo: {},
    cats: {},
    count: 0,
  };
  if (!period) return res;
  for (const t of data.tx) {
    if (periodOf(t.f) !== period) continue;
    res.count++;
    const v = Number(t.m) || 0;
    if (natOf(data.tipos, t.t) === "Ingreso") {
      res.ing += v;
    } else {
      res.gas += v;
      res.byTipo[t.t] = (res.byTipo[t.t] || 0) + v;
      res.cats[t.c] = (res.cats[t.c] || 0) + v;
    }
  }
  res.aho = res.ing - res.gas;
  res.pc = res.ing ? res.aho / res.ing : 0;
  return res;
}

export interface TrendPoint {
  period: string;
  label: string;
  value: number;
}

/** Serie de ahorro de los últimos `n` periodos hasta el seleccionado. */
export function trend(
  data: Pick<FinanceData, "tx" | "tipos">,
  period: string | null,
  n = 6,
): TrendPoint[] {
  const ps = listPeriods(data.tx);
  if (!period) return [];
  const i = ps.indexOf(period);
  if (i < 0) return [];
  const slice = ps.slice(Math.max(0, i - (n - 1)), i + 1);
  return slice.map((p) => {
    const c = compute(data, p);
    const m = Number(p.split("-")[1]);
    return { period: p, label: ABR[m - 1] ?? p, value: c.aho };
  });
}

/** Ordena entradas {clave: valor} de mayor a menor. */
export function sortedEntries(rec: Record<string, number>): [string, number][] {
  return Object.entries(rec).sort((a, b) => b[1] - a[1]);
}
