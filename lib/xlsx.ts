import * as XLSX from "xlsx";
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

function dateToISO(d: Date): string {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

type Cell = string | number;

/** Construye un workbook .xlsx con TODO el estado (3 hojas). */
export function buildXlsx(data: FinanceData): ArrayBuffer {
  const mov: Cell[][] = [
    ["Fecha", "Tipo", "Naturaleza", "Categoría", "Descripción", "Monto"],
  ];
  for (const t of [...data.tx].sort((a, b) => a.f.localeCompare(b.f))) {
    mov.push([t.f, t.t, natOf(data.tipos, t.t), t.c, t.d || "", t.m]);
  }

  const cfg: Cell[][] = [["Meta", "Objetivo", "Ahorrado"]];
  for (const m of data.metas) cfg.push([m.nombre, m.objetivo, m.ahorrado]);
  cfg.push([]);
  cfg.push(["PresupuestoGastos", data.presupuesto.gastos]);
  cfg.push(["MetaAhorro", data.presupuesto.metaAhorro]);

  const n = Math.max(data.tipos.length, data.categorias.length);
  const lis: Cell[][] = [["Tipo", "Naturaleza", "", "Categoría"]];
  for (let i = 0; i < n; i++) {
    lis.push([
      data.tipos[i]?.n ?? "",
      data.tipos[i]?.nat ?? "",
      "",
      data.categorias[i] ?? "",
    ]);
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(mov), "Movimientos");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(cfg), "Config");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(lis), "Listas");
  return XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
}

/** Parsea un .xlsx generado por la app (o uno compatible). */
export function parseXlsx(buf: ArrayBuffer): ParsedData {
  const wb = XLSX.read(buf, { type: "array", cellDates: true });

  const tx: Transaction[] = [];
  const tipoMap = new Map<string, Nature>();
  const cats = new Set<string>();
  let skipped = 0;
  let hasConfig = false;

  const movWs = wb.Sheets["Movimientos"] ?? wb.Sheets[wb.SheetNames[0]];
  if (movWs) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(movWs, {
      header: 1,
      raw: true,
    });
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r[0] == null || String(r[0]).trim() === "") continue;

      const f =
        r[0] instanceof Date
          ? dateToISO(r[0] as Date)
          : normalizeDate(String(r[0]).trim());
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
  }

  const metas: Meta[] = [];
  let presupuesto: Presupuesto | undefined;
  const cfgWs = wb.Sheets["Config"];
  if (cfgWs) {
    hasConfig = true;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(cfgWs, {
      header: 1,
      raw: true,
    });
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r[0] == null) continue;
      const key = String(r[0]).trim();
      if (!key) continue;
      if (key === "PresupuestoGastos") {
        presupuesto = {
          gastos: toNumber(r[1]),
          metaAhorro: presupuesto?.metaAhorro ?? 0,
        };
      } else if (key === "MetaAhorro") {
        presupuesto = {
          gastos: presupuesto?.gastos ?? 0,
          metaAhorro: toNumber(r[1]),
        };
      } else if (key !== "Meta") {
        metas.push({
          nombre: key,
          objetivo: toNumber(r[1]),
          ahorrado: toNumber(r[2]),
        });
      }
    }
  }

  const lisWs = wb.Sheets["Listas"];
  if (lisWs) {
    hasConfig = true;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(lisWs, {
      header: 1,
      raw: true,
    });
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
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
