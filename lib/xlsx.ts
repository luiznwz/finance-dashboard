import * as XLSX from "xlsx";
import type { FinanceData, ParsedData } from "./types";
import { buildSheets, parseSheets, SHEET_NAMES } from "./sheet-model";

/** Construye un workbook .xlsx con TODO el estado (3 hojas). */
export function buildXlsx(data: FinanceData): ArrayBuffer {
  const { movimientos, config, listas } = buildSheets(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(movimientos),
    SHEET_NAMES.mov,
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(config),
    SHEET_NAMES.cfg,
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(listas),
    SHEET_NAMES.lis,
  );
  return XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
}

function sheetRows(wb: XLSX.WorkBook, name: string): unknown[][] {
  const ws = wb.Sheets[name];
  if (!ws) return [];
  return XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true });
}

/** Parsea un .xlsx generado por la app (o uno compatible). */
export function parseXlsx(buf: ArrayBuffer): ParsedData {
  const wb = XLSX.read(buf, { type: "array", cellDates: true });
  const movimientos = sheetRows(wb, SHEET_NAMES.mov).length
    ? sheetRows(wb, SHEET_NAMES.mov)
    : sheetRows(wb, wb.SheetNames[0]);
  return parseSheets({
    movimientos,
    config: sheetRows(wb, SHEET_NAMES.cfg),
    listas: sheetRows(wb, SHEET_NAMES.lis),
  });
}
