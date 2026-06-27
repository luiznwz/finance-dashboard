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

const HEADER = ["Fecha", "Tipo", "Naturaleza", "Categoría", "Descripción", "Monto"];

function esc(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function pad(x: string): string {
  return x.padStart(2, "0");
}

/**
 * Parsea un número tolerando formatos en español/europeo:
 * "1.234,56" → 1234.56, "(500)" → -500, "500-" → -500, "L 1,200.00" → 1200.
 */
export function toNumber(v: unknown): number {
  let s = String(v ?? "").trim();
  if (!s) return 0;

  let neg = false;
  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1);
  }
  s = s.replace(/[^\d.,-]/g, "");
  if (/-/.test(s)) neg = true;
  s = s.replace(/-/g, "");
  if (!s) return 0;

  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma > -1 && lastDot > -1) {
    // Ambos presentes: el separador más a la derecha es el decimal.
    if (lastComma > lastDot) s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
  } else if (lastComma > -1) {
    const parts = s.split(",");
    const last = parts[parts.length - 1];
    // "12,5" / "1234,56" → decimal ; "1,234" / "1,000,000" → agrupación
    if (parts.length === 2 && last.length !== 3) s = s.replace(",", ".");
    else s = s.replace(/,/g, "");
  } else {
    const parts = s.split(".");
    // Múltiples puntos = agrupación europea (1.234.567); uno solo = decimal.
    if (parts.length > 2) s = s.replace(/\./g, "");
  }

  const n = Number(s);
  if (!Number.isFinite(n)) return 0;
  return neg ? -n : n;
}

/**
 * Serializa TODO el estado a CSV (compatible con Excel):
 * el ledger de movimientos, y debajo una sección de configuración
 * (tipos, categorías, metas y presupuesto) para que el archivo sea la
 * fuente de verdad completa. Incluye BOM y `sep=,`.
 */
export function serializeCsv(data: FinanceData): string {
  const lines: string[] = ["sep=,", HEADER.join(",")];

  for (const t of [...data.tx].sort((a, b) => a.f.localeCompare(b.f))) {
    lines.push(
      [t.f, t.t, natOf(data.tipos, t.t), t.c, t.d || "", t.m].map(esc).join(","),
    );
  }

  lines.push("");
  lines.push("# Configuración del panel — no borrar estas filas");
  for (const t of data.tipos) lines.push(["# TIPO", t.n, t.nat].map(esc).join(","));
  for (const c of data.categorias) lines.push(["# CATEGORIA", c].map(esc).join(","));
  for (const m of data.metas)
    lines.push(["# META", m.nombre, m.objetivo, m.ahorrado].map(esc).join(","));
  lines.push(
    ["# PRESUPUESTO", data.presupuesto.gastos, data.presupuesto.metaAhorro]
      .map(esc)
      .join(","),
  );

  return "﻿" + lines.join("\r\n");
}

function tokenize(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          q = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      q = true;
    } else if (ch === ",") {
      row.push(cur);
      cur = "";
    } else if (ch === "\n") {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur !== "" || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

/** Normaliza una fecha a YYYY-MM-DD; acepta varios formatos comunes. */
export function normalizeDate(raw: string): string | null {
  const s = raw.trim();
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m = s.match(/^(\d{4})[-/](\d{1,2})$/); // sólo año-mes → día 01
  if (m) return `${m[1]}-${pad(m[2])}-01`;
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/); // DD/MM/YYYY
  if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  return null;
}

export function parseCsv(text: string): ParsedData {
  const clean = text.replace(/^﻿/, "").replace(/\r/g, "");
  const rows = tokenize(clean);

  const tx: Transaction[] = [];
  const tipoMap = new Map<string, Nature>();
  const cats = new Set<string>();
  const metas: Meta[] = [];
  let presupuesto: Presupuesto | undefined;
  let hasConfig = false;
  let skipped = 0;

  for (const r of rows) {
    const a0 = (r[0] ?? "").trim();
    if (!a0) continue;
    if (/^sep=/i.test(a0)) continue;
    if (a0.toLowerCase() === "fecha") continue;

    // Secciones de configuración (filas que empiezan con #).
    if (a0.startsWith("#")) {
      const marker = a0.replace(/^#\s*/, "").toUpperCase();
      if (marker === "TIPO") {
        hasConfig = true;
        const n = (r[1] ?? "").trim();
        if (n && n !== "Nombre")
          tipoMap.set(n, /ingreso/i.test(r[2] ?? "") ? "Ingreso" : "Gasto");
      } else if (marker === "CATEGORIA") {
        hasConfig = true;
        const n = (r[1] ?? "").trim();
        if (n && n !== "Nombre") cats.add(n);
      } else if (marker === "META") {
        hasConfig = true;
        const nombre = (r[1] ?? "").trim();
        if (nombre && nombre !== "Nombre")
          metas.push({
            nombre,
            objetivo: toNumber(r[2]),
            ahorrado: toNumber(r[3]),
          });
      } else if (marker === "PRESUPUESTO") {
        hasConfig = true;
        const g = (r[1] ?? "").trim();
        if (g && g !== "Gastos")
          presupuesto = { gastos: toNumber(r[1]), metaAhorro: toNumber(r[2]) };
      }
      // Cualquier otra fila "#" es un comentario: se ignora.
      continue;
    }

    const f = normalizeDate(a0);
    if (!f) {
      skipped++;
      continue;
    }

    let tipo: string;
    let nat: Nature;
    let cat: string;
    let desc: string;
    let monto: number;

    const hasNat =
      r.length >= 6 && /^(ingreso|gasto)$/i.test((r[2] ?? "").trim());
    if (hasNat) {
      tipo = (r[1] ?? "").trim() || "Gasto Variable";
      nat = /ingreso/i.test(r[2] ?? "") ? "Ingreso" : "Gasto";
      cat = (r[3] ?? "").trim() || "Otros";
      desc = (r[4] ?? "").trim();
      monto = toNumber(r[5]);
    } else {
      tipo = (r[1] ?? "").trim() || "Gasto Variable";
      cat = (r[2] ?? "").trim() || "Otros";
      desc = (r[3] ?? "").trim();
      monto = toNumber(r[4]);
      nat = isLikelyIncome(tipo) ? "Ingreso" : "Gasto";
    }

    tx.push({ id: uid(), f, t: tipo, c: cat, d: desc, m: monto });
    if (tipo && !tipoMap.has(tipo)) tipoMap.set(tipo, nat);
    if (cat) cats.add(cat);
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

/**
 * Heurística (sólo para archivos legacy sin columna Naturaleza):
 * sólo se considera ingreso si el tipo EMPIEZA por una palabra de ingreso
 * y no contiene "gasto" (evita clasificar mal "Gasto por negocio").
 */
export function isLikelyIncome(tipo: string): boolean {
  const t = tipo.trim().toLowerCase();
  if (/gasto|egreso|pago/.test(t)) return false;
  return /^(ingreso|salario|sueldo|bono|freelance|negocio|honorario|comisi[oó]n|renta|dividendo|venta|reembolso)/.test(
    t,
  );
}
