import { dataToBlob } from "./persist-file";
import type { FinanceData } from "./types";

/** Descarga una copia del estado en el formato indicado por la extensión. */
export function downloadFile(data: FinanceData, filename: string): void {
  const blob = dataToBlob(data, filename);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
