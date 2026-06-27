import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  FinanceData,
  Meta,
  Nature,
  ParsedData,
  Presupuesto,
  SaveStatus,
  Tipo,
  Transaction,
} from "./types";
import { uid } from "./format";
import { dataToBlob } from "./persist-file";
import { writeHandle } from "./fs-access";

/* --------------------------- Datos por defecto --------------------------- */

const defaultTipos = (): Tipo[] => [
  { n: "Ingreso", nat: "Ingreso" },
  { n: "Gasto Fijo", nat: "Gasto" },
  { n: "Gasto Variable", nat: "Gasto" },
];

const defaultCategorias = (): string[] => [
  "Salario",
  "Freelance",
  "Negocio",
  "Vivienda",
  "Servicios",
  "Alimentación",
  "Transporte",
  "Salud",
  "Educación",
  "Entretenimiento",
  "Ropa",
  "Hogar",
  "Otros",
];

// Datos de ejemplo para que el dashboard no se vea vacío la primera vez.
const SEED_ROWS: [string, string, string, number][] = [
  ["2025-02", "Ingreso", "Salario", 14000],
  ["2025-02", "Gasto Fijo", "Vivienda", 3200],
  ["2025-02", "Gasto Fijo", "Servicios", 2200],
  ["2025-02", "Gasto Variable", "Alimentación", 3900],
  ["2025-02", "Gasto Variable", "Transporte", 1800],
  ["2025-02", "Gasto Variable", "Otros", 2300],
  ["2025-03", "Ingreso", "Salario", 15000],
  ["2025-03", "Gasto Fijo", "Vivienda", 3200],
  ["2025-03", "Gasto Fijo", "Servicios", 2200],
  ["2025-03", "Gasto Fijo", "Salud", 1200],
  ["2025-03", "Gasto Variable", "Alimentación", 4000],
  ["2025-03", "Gasto Variable", "Transporte", 1900],
  ["2025-03", "Gasto Variable", "Otros", 1600],
  ["2025-04", "Ingreso", "Salario", 16000],
  ["2025-04", "Gasto Fijo", "Vivienda", 3200],
  ["2025-04", "Gasto Fijo", "Servicios", 2300],
  ["2025-04", "Gasto Fijo", "Salud", 1200],
  ["2025-04", "Gasto Variable", "Alimentación", 4100],
  ["2025-04", "Gasto Variable", "Transporte", 1900],
  ["2025-04", "Gasto Variable", "Otros", 2100],
  ["2025-05", "Ingreso", "Salario", 17500],
  ["2025-05", "Gasto Fijo", "Vivienda", 3200],
  ["2025-05", "Gasto Fijo", "Servicios", 2300],
  ["2025-05", "Gasto Fijo", "Salud", 1300],
  ["2025-05", "Gasto Variable", "Alimentación", 4200],
  ["2025-05", "Gasto Variable", "Transporte", 2000],
  ["2025-05", "Gasto Variable", "Otros", 2200],
  ["2025-06", "Ingreso", "Salario", 18600],
  ["2025-06", "Gasto Fijo", "Vivienda", 3200],
  ["2025-06", "Gasto Fijo", "Servicios", 2300],
  ["2025-06", "Gasto Fijo", "Salud", 1500],
  ["2025-06", "Gasto Variable", "Alimentación", 4200],
  ["2025-06", "Gasto Variable", "Transporte", 2000],
  ["2025-06", "Gasto Variable", "Otros", 2300],
  ["2025-07", "Ingreso", "Salario", 18000],
  ["2025-07", "Ingreso", "Freelance", 2000],
  ["2025-07", "Gasto Fijo", "Vivienda", 3200],
  ["2025-07", "Gasto Fijo", "Servicios", 2300],
  ["2025-07", "Gasto Fijo", "Salud", 1500],
  ["2025-07", "Gasto Variable", "Alimentación", 4200],
  ["2025-07", "Gasto Variable", "Transporte", 2000],
  ["2025-07", "Gasto Variable", "Otros", 2300],
];

function seedData(): FinanceData {
  return {
    tx: SEED_ROWS.map((r) => ({
      id: uid(),
      f: `${r[0]}-15`,
      t: r[1],
      c: r[2],
      d: "",
      m: r[3],
    })),
    tipos: defaultTipos(),
    categorias: defaultCategorias(),
    metas: [
      { nombre: "Fondo de Emergencia", objetivo: 50000, ahorrado: 10000 },
      { nombre: "Gym / Suplementos", objetivo: 5000, ahorrado: 3000 },
      { nombre: "Viaje", objetivo: 20000, ahorrado: 7000 },
      { nombre: "Gustos / Extras", objetivo: 5000, ahorrado: 2000 },
    ],
    presupuesto: { gastos: 20000, metaAhorro: 0.2 },
  };
}

/* --------------------------------- Store --------------------------------- */

export interface FinanceStore extends FinanceData {
  hydrated: boolean;
  /** Handle del archivo conectado (no se persiste). */
  handle: FileSystemFileHandle | null;
  /** Handle recordado que necesita re-autorización del usuario. */
  pendingHandle: FileSystemFileHandle | null;
  fileName: string | null;
  saveStatus: SaveStatus;

  setHydrated: () => void;

  // Movimientos
  addTx: (tx: Omit<Transaction, "id">) => void;
  updateTx: (id: string, patch: Partial<Omit<Transaction, "id">>) => void;
  deleteTx: (id: string) => void;
  clearTx: () => void;

  // Tipos
  addTipo: (tipo: Tipo) => void;
  deleteTipo: (index: number) => void;

  // Categorías
  addCategoria: (name: string) => void;
  deleteCategoria: (index: number) => void;

  // Metas
  addMeta: (meta: Omit<Meta, "ahorrado">) => void;
  updateMeta: (index: number, patch: Partial<Meta>) => void;
  deleteMeta: (index: number) => void;

  // Presupuesto
  setPresupuesto: (patch: Partial<Presupuesto>) => void;

  // Archivo
  importData: (parsed: ParsedData) => void;
  setHandle: (handle: FileSystemFileHandle, name: string) => void;
  setPending: (handle: FileSystemFileHandle, name: string) => void;
  disconnect: () => void;
  saveNow: () => Promise<void>;
}

function ensureCategoria(list: string[], c: string): string[] {
  return c && !list.includes(c) ? [...list, c] : list;
}

function mergeTipos(existing: Tipo[], incoming: Tipo[]): Tipo[] {
  const map = new Map<string, Nature>();
  for (const t of existing) map.set(t.n, t.nat);
  for (const t of incoming) map.set(t.n, t.nat); // los del archivo mandan
  return [...map].map(([n, nat]) => ({ n, nat }));
}

export const useFinance = create<FinanceStore>()(
  persist(
    (set, get) => {
      let saveTimer: ReturnType<typeof setTimeout> | null = null;

      // Guarda en el archivo conectado (con debounce).
      const scheduleSave = () => {
        if (!get().handle) return;
        set({ saveStatus: "saving" });
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = setTimeout(async () => {
          const s = get();
          if (!s.handle) return;
          try {
            await writeHandle(s.handle, dataToBlob(s, s.handle.name));
            set({ saveStatus: "saved" });
          } catch {
            set({ saveStatus: "error" });
          }
        }, 500);
      };

      return {
        ...seedData(),
        hydrated: false,
        handle: null,
        pendingHandle: null,
        fileName: null,
        saveStatus: "idle",

        setHydrated: () => set({ hydrated: true }),

        addTx: (tx) => {
          set((s) => ({
            tx: [...s.tx, { ...tx, id: uid() }],
            categorias: ensureCategoria(s.categorias, tx.c),
          }));
          scheduleSave();
        },
        updateTx: (id, patch) => {
          set((s) => ({
            tx: s.tx.map((t) => (t.id === id ? { ...t, ...patch } : t)),
            categorias: patch.c
              ? ensureCategoria(s.categorias, patch.c)
              : s.categorias,
          }));
          scheduleSave();
        },
        deleteTx: (id) => {
          set((s) => ({ tx: s.tx.filter((t) => t.id !== id) }));
          scheduleSave();
        },
        clearTx: () => {
          set({ tx: [] });
          scheduleSave();
        },

        addTipo: (tipo) => {
          set((s) =>
            s.tipos.some((x) => x.n === tipo.n)
              ? s
              : { tipos: [...s.tipos, tipo] },
          );
          scheduleSave();
        },
        deleteTipo: (index) => {
          set((s) => ({ tipos: s.tipos.filter((_, i) => i !== index) }));
          scheduleSave();
        },

        addCategoria: (name) => {
          set((s) => ({ categorias: ensureCategoria(s.categorias, name) }));
          scheduleSave();
        },
        deleteCategoria: (index) => {
          set((s) => ({
            categorias: s.categorias.filter((_, i) => i !== index),
          }));
          scheduleSave();
        },

        addMeta: (meta) => {
          set((s) => ({
            metas: [...s.metas, { ...meta, ahorrado: 0 }],
          }));
          scheduleSave();
        },
        updateMeta: (index, patch) => {
          set((s) => ({
            metas: s.metas.map((m, i) => (i === index ? { ...m, ...patch } : m)),
          }));
          scheduleSave();
        },
        deleteMeta: (index) => {
          set((s) => ({ metas: s.metas.filter((_, i) => i !== index) }));
          scheduleSave();
        },

        setPresupuesto: (patch) => {
          set((s) => ({ presupuesto: { ...s.presupuesto, ...patch } }));
          scheduleSave();
        },

        importData: (parsed) => {
          set((s) => ({
            tx: parsed.tx,
            tipos: mergeTipos(s.tipos, parsed.tipos),
            categorias: Array.from(
              new Set([...s.categorias, ...parsed.categorias]),
            ),
            metas: parsed.hasConfig && parsed.metas ? parsed.metas : s.metas,
            presupuesto: parsed.presupuesto ?? s.presupuesto,
          }));
        },

        setHandle: (handle, name) => {
          set({
            handle,
            pendingHandle: null,
            fileName: name,
            saveStatus: "saved",
          });
        },
        setPending: (handle, name) => {
          set({ pendingHandle: handle, fileName: name });
        },
        disconnect: () => {
          set({
            handle: null,
            pendingHandle: null,
            fileName: null,
            saveStatus: "idle",
          });
        },
        saveNow: async () => {
          const s = get();
          if (!s.handle) return;
          set({ saveStatus: "saving" });
          try {
            await writeHandle(s.handle, dataToBlob(s, s.handle.name));
            set({ saveStatus: "saved" });
          } catch {
            set({ saveStatus: "error" });
          }
        },
      };
    },
    {
      name: "finance-dashboard-v1",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? window.localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            },
      ),
      partialize: (s) => ({
        tx: s.tx,
        tipos: s.tipos,
        categorias: s.categorias,
        metas: s.metas,
        presupuesto: s.presupuesto,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    },
  ),
);
