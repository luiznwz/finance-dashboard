import { serializeCsv, parseCsv } from "./csv";
import { buildXlsx, parseXlsx } from "./xlsx";
import type { FinanceData, ParsedData } from "./types";

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** ¿El nombre del archivo es un Excel (.xlsx/.xls)? */
export const isXlsx = (name?: string | null): boolean =>
  /\.xlsx?$/i.test(name ?? "");

/** Serializa el estado al formato correcto según la extensión del archivo. */
export function dataToBlob(data: FinanceData, name?: string | null): Blob {
  if (isXlsx(name)) return new Blob([buildXlsx(data)], { type: XLSX_MIME });
  return new Blob([serializeCsv(data)], { type: "text/csv;charset=utf-8;" });
}

/** Lee y parsea un archivo conectado (Excel o CSV) según su extensión. */
export async function readFileData(
  handle: FileSystemFileHandle,
): Promise<ParsedData> {
  const file = await handle.getFile();
  if (isXlsx(handle.name)) return parseXlsx(await file.arrayBuffer());
  return parseCsv(await file.text());
}
