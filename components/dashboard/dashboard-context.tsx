"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useFinance } from "@/lib/store";
import { listPeriods } from "@/lib/finance";

interface DashboardContextValue {
  /** Periodo seleccionado "YYYY-MM" o null si no hay datos. */
  period: string | null;
  /** Periodos disponibles (ordenados). */
  periods: string[];
  setPeriod: (p: string) => void;
  /** Id del movimiento en edición, o null. */
  editId: string | null;
  setEditId: (id: string | null) => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const tx = useFinance((s) => s.tx);
  const periods = useMemo(() => listPeriods(tx), [tx]);
  // Sólo guardamos la elección EXPLÍCITA del usuario; el periodo efectivo se
  // deriva (cae al más reciente si no hay elección o ya no es válida).
  const [selected, setSelected] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);

  const period = useMemo(() => {
    if (periods.length === 0) return null;
    if (selected && periods.includes(selected)) return selected;
    return periods[periods.length - 1];
  }, [periods, selected]);

  const setPeriod = useCallback((p: string) => setSelected(p), []);

  const value = useMemo(
    () => ({ period, periods, setPeriod, editId, setEditId }),
    [period, periods, setPeriod, editId],
  );

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  if (!ctx)
    throw new Error("useDashboard debe usarse dentro de <DashboardProvider>");
  return ctx;
}
