export type Nature = "Ingreso" | "Gasto";

/** Un "tipo" de movimiento (ej. "Gasto Fijo") que cuenta como ingreso o gasto. */
export interface Tipo {
  n: string;
  nat: Nature;
}

/** Un movimiento / transacción. */
export interface Transaction {
  id: string;
  /** Fecha en formato YYYY-MM-DD */
  f: string;
  /** Tipo (nombre, referencia a Tipo.n) */
  t: string;
  /** Categoría */
  c: string;
  /** Descripción (opcional) */
  d: string;
  /** Monto */
  m: number;
}

/** Meta de ahorro. */
export interface Meta {
  nombre: string;
  objetivo: number;
  ahorrado: number;
}

/** Presupuesto del mes. */
export interface Presupuesto {
  /** Tope de gastos */
  gastos: number;
  /** Meta de ahorro como fracción (0..1) */
  metaAhorro: number;
}

/** El estado financiero que se persiste. */
export interface FinanceData {
  tx: Transaction[];
  tipos: Tipo[];
  categorias: string[];
  metas: Meta[];
  presupuesto: Presupuesto;
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";

/** Resultado de parsear un archivo conectado (CSV o XLSX). */
export interface ParsedData {
  tx: Transaction[];
  tipos: Tipo[];
  categorias: string[];
  /** Sólo presente si el archivo traía la sección/hoja de configuración. */
  metas?: Meta[];
  presupuesto?: Presupuesto;
  /** El archivo incluía configuración (metas, presupuesto, listas). */
  hasConfig: boolean;
  /** Cantidad de filas con fecha inválida que se descartaron. */
  skipped: number;
}
