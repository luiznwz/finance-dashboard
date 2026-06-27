import type {
  FinanceData,
  Meta,
  Nature,
  ParsedData,
  Presupuesto,
  Transaction,
} from "./types";
import { natOf } from "./finance";
import { uid } from "./format";
import { isLikelyIncome, normalizeDate, toNumber } from "./csv";

export type Cell = string | number;

export interface SheetSet {
  movimientos: Cell[][];
  config: Cell[][];
  listas: Cell[][];
}

export const SHEET_NAMES = {
  mov: "Movimientos",
  cfg: "Config",
  lis: "Listas",
} as const;

/** Construye las 3 hojas (como arrays de filas) a partir del estado. */
export function buildSheets(data: FinanceData): SheetSet {
  const movimientos: Cell[][] = [
    ["Fecha", "Tipo", "Naturaleza", "Categoría", "Descripción", "Monto"],
  ];
  for (const t of [...data.tx].sort((a, b) => a.f.localeCompare(b.f))) {
    movimientos.push([t.f, t.t, natOf(data.tipos, t.t), t.c, t.d || "", t.m]);
  }

  const config: Cell[][] = [["Meta", "Objetivo", "Ahorrado"]];
  for (const m of data.metas) config.push([m.nombre, m.objetivo, m.ahorrado]);
  config.push([""]);
  config.push(["PresupuestoGastos", data.presupuesto.gastos]);
  config.push(["MetaAhorro", data.presupuesto.metaAhorro]);

  const n = Math.max(data.tipos.length, data.categorias.length);
  const listas: Cell[][] = [["Tipo", "Naturaleza", "", "Categoría"]];
  for (let i = 0; i < n; i++) {
    listas.push([
      data.tipos[i]?.n ?? "",
      data.tipos[i]?.nat ?? "",
      "",
      data.categorias[i] ?? "",
    ]);
  }

  return { movimientos, config, listas };
}

function dateCell(v: unknown): string | null {
  if (v instanceof Date) {
    const local = new Date(v.getTime() - v.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }
  const s = String(v ?? "").trim();
  return s ? normalizeDate(s) : null;
}

/** Parsea las 3 hojas (arrays de filas) de vuelta al estado. */
export function parseSheets(s: {
  movimientos?: unknown[][];
  config?: unknown[][];
  listas?: unknown[][];
}): ParsedData {
  const tx: Transaction[] = [];
  const tipoMap = new Map<string, Nature>();
  const cats = new Set<string>();
  let skipped = 0;
  let hasConfig = false;

  const mov = s.movimientos ?? [];
  for (let i = 1; i < mov.length; i++) {
    const r = mov[i];
    if (!r || r[0] == null || String(r[0]).trim() === "") continue;
    const f = dateCell(r[0]);
    if (!f) {
      skipped++;
      continue;
    }

    let tipo: string;
    let nat: Nature;
    let cat: string;
    let desc: string;
    let monto: number;
    const natCell = String(r[2] ?? "").trim();
    if (/^(ingreso|gasto)$/i.test(natCell)) {
      tipo = String(r[1] ?? "").trim() || "Gasto Variable";
      nat = /ingreso/i.test(natCell) ? "Ingreso" : "Gasto";
      cat = String(r[3] ?? "").trim() || "Otros";
      desc = String(r[4] ?? "").trim();
      monto = toNumber(r[5]);
    } else {
      tipo = String(r[1] ?? "").trim() || "Gasto Variable";
      cat = String(r[2] ?? "").trim() || "Otros";
      desc = String(r[3] ?? "").trim();
      monto = toNumber(r[4]);
      nat = isLikelyIncome(tipo) ? "Ingreso" : "Gasto";
    }

    tx.push({ id: uid(), f, t: tipo, c: cat, d: desc, m: monto });
    if (tipo && !tipoMap.has(tipo)) tipoMap.set(tipo, nat);
    if (cat) cats.add(cat);
  }

  const metas: Meta[] = [];
  let presupuesto: Presupuesto | undefined;
  const cfg = s.config ?? [];
  if (cfg.length) {
    hasConfig = true;
    for (let i = 1; i < cfg.length; i++) {
      const r = cfg[i];
      if (!r || r[0] == null) continue;
      const key = String(r[0]).trim();
      if (!key) continue;
      if (key === "PresupuestoGastos")
        presupuesto = {
          gastos: toNumber(r[1]),
          metaAhorro: presupuesto?.metaAhorro ?? 0,
        };
      else if (key === "MetaAhorro")
        presupuesto = {
          gastos: presupuesto?.gastos ?? 0,
          metaAhorro: toNumber(r[1]),
        };
      else if (key !== "Meta")
        metas.push({
          nombre: key,
          objetivo: toNumber(r[1]),
          ahorrado: toNumber(r[2]),
        });
    }
  }

  const lis = s.listas ?? [];
  if (lis.length) {
    hasConfig = true;
    for (let i = 1; i < lis.length; i++) {
      const r = lis[i];
      if (!r) continue;
      const tn = String(r[0] ?? "").trim();
      if (tn)
        tipoMap.set(tn, /ingreso/i.test(String(r[1] ?? "")) ? "Ingreso" : "Gasto");
      const c = String(r[3] ?? "").trim();
      if (c) cats.add(c);
    }
  }

  return {
    tx,
    tipos: [...tipoMap].map(([n, nat]) => ({ n, nat })),
    categorias: [...cats],
    metas: hasConfig ? metas : undefined,
    presupuesto,
    hasConfig,
    skipped,
  };
}
