import type { FinanceData, ParsedData } from "../types";
import { buildSheets, parseSheets, SHEET_NAMES } from "../sheet-model";
import { SHEET_TITLE } from "./config";
import { getToken } from "./gis";

const SHEETS = "https://sheets.googleapis.com/v4/spreadsheets";
const DRIVE = "https://www.googleapis.com/drive/v3/files";

async function api<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const token = await getToken();
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let detail = "";
    try {
      const j = (await res.json()) as { error?: { message?: string } };
      detail = j?.error?.message ?? "";
    } catch {
      /* ignore */
    }
    throw new Error(`HTTP ${res.status}${detail ? ": " + detail : ""}`);
  }
  return res.json() as Promise<T>;
}

/** Crea una nueva hoja de cálculo con las 3 pestañas y devuelve su id. */
export async function createSpreadsheet(): Promise<string> {
  const json = await api<{ spreadsheetId: string }>(SHEETS, {
    method: "POST",
    body: JSON.stringify({
      properties: { title: SHEET_TITLE },
      sheets: [
        { properties: { title: SHEET_NAMES.mov } },
        { properties: { title: SHEET_NAMES.cfg } },
        { properties: { title: SHEET_NAMES.lis } },
      ],
    }),
  });
  return json.spreadsheetId;
}

/** Busca una hoja existente creada por la app (drive.file sólo ve las suyas). */
export async function findSpreadsheet(): Promise<string | null> {
  const q = encodeURIComponent(
    `name='${SHEET_TITLE}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`,
  );
  const json = await api<{ files?: { id: string }[] }>(
    `${DRIVE}?q=${q}&fields=files(id,name)&pageSize=1&orderBy=createdTime`,
  );
  return json.files?.[0]?.id ?? null;
}

/** Lee las 3 pestañas y reconstruye el estado. */
export async function readData(spreadsheetId: string): Promise<ParsedData> {
  const ranges = [SHEET_NAMES.mov, SHEET_NAMES.cfg, SHEET_NAMES.lis]
    .map((r) => `ranges=${encodeURIComponent(r)}`)
    .join("&");
  const json = await api<{ valueRanges?: { values?: unknown[][] }[] }>(
    `${SHEETS}/${spreadsheetId}/values:batchGet?${ranges}&majorDimension=ROWS`,
  );
  const vr = json.valueRanges ?? [];
  return parseSheets({
    movimientos: vr[0]?.values ?? [],
    config: vr[1]?.values ?? [],
    listas: vr[2]?.values ?? [],
  });
}

/** Sobrescribe las 3 pestañas con el estado actual. */
export async function writeData(
  spreadsheetId: string,
  data: FinanceData,
): Promise<void> {
  const { movimientos, config, listas } = buildSheets(data);
  await api(`${SHEETS}/${spreadsheetId}/values:batchClear`, {
    method: "POST",
    body: JSON.stringify({
      ranges: [SHEET_NAMES.mov, SHEET_NAMES.cfg, SHEET_NAMES.lis],
    }),
  });
  await api(`${SHEETS}/${spreadsheetId}/values:batchUpdate`, {
    method: "POST",
    body: JSON.stringify({
      valueInputOption: "RAW",
      data: [
        { range: SHEET_NAMES.mov, values: movimientos },
        { range: SHEET_NAMES.cfg, values: config },
        { range: SHEET_NAMES.lis, values: listas },
      ],
    }),
  });
}

export const sheetUrl = (id: string): string =>
  `https://docs.google.com/spreadsheets/d/${id}/edit`;
