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
import { writeData as writeGoogle } from "./google/sheets";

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

// El panel empieza VACÍO (pensado para compartir el link: cada persona
// arranca de cero y va llenando sus propios datos).
function seedData(): FinanceData {
  return {
    tx: [],
    tipos: defaultTipos(),
    categorias: defaultCategorias(),
    metas: [],
    presupuesto: { gastos: 0, metaAhorro: 0.2 },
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
  /** Id de la hoja de Google conectada (se persiste para recordarla). */
  googleId: string | null;
  /** Hay token de Google activo (sesión iniciada en este navegador). */
  googleActive: boolean;
  /** Nombre / correo de la cuenta de Google conectada. */
  googleUser: string | null;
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

  // Archivo / nube
  importData: (parsed: ParsedData) => void;
  setHandle: (handle: FileSystemFileHandle, name: string) => void;
  setPending: (handle: FileSystemFileHandle, name: string) => void;
  disconnect: () => void;
  setGoogle: (id: string, user?: string | null) => void;
  activateGoogle: (user?: string | null) => void;
  clearGoogle: () => void;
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

      const googleSaving = (s: FinanceStore) => s.googleActive && !!s.googleId;

      // Guarda en el destino conectado (Google o archivo) con debounce.
      const scheduleSave = () => {
        const cur = get();
        if (!cur.handle && !googleSaving(cur)) return;
        set({ saveStatus: "saving" });
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = setTimeout(async () => {
          const s = get();
          try {
            if (googleSaving(s)) await writeGoogle(s.googleId!, s);
            else if (s.handle)
              await writeHandle(s.handle, dataToBlob(s, s.handle.name));
            else return;
            set({ saveStatus: "saved" });
          } catch {
            set({ saveStatus: "error" });
          }
        }, 700);
      };

      return {
        ...seedData(),
        hydrated: false,
        handle: null,
        pendingHandle: null,
        fileName: null,
        googleId: null,
        googleActive: false,
        googleUser: null,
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
            googleId: null,
            googleActive: false,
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
        setGoogle: (id, user) => {
          set({
            googleId: id,
            googleActive: true,
            googleUser: user ?? null,
            handle: null,
            pendingHandle: null,
            fileName: null,
            saveStatus: "saved",
          });
        },
        activateGoogle: (user) =>
          set(user !== undefined ? { googleActive: true, googleUser: user } : { googleActive: true }),
        clearGoogle: () =>
          set({
            googleId: null,
            googleActive: false,
            googleUser: null,
            saveStatus: "idle",
          }),
        saveNow: async () => {
          const s = get();
          if (!s.handle && !googleSaving(s)) return;
          set({ saveStatus: "saving" });
          try {
            if (googleSaving(s)) await writeGoogle(s.googleId!, s);
            else if (s.handle)
              await writeHandle(s.handle, dataToBlob(s, s.handle.name));
            set({ saveStatus: "saved" });
          } catch {
            set({ saveStatus: "error" });
          }
        },
      };
    },
    {
      // v2: empieza vacío (descarta el cache de demo de versiones anteriores).
      name: "finance-dashboard-v2",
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
        googleId: s.googleId,
        googleUser: s.googleUser,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    },
  ),
);
