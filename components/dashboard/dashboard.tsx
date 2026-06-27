"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useFinance } from "@/lib/store";
import { fsSupported, loadHandle, queryPermission } from "@/lib/fs-access";
import { readFileData } from "@/lib/persist-file";
import { googleConfigured } from "@/lib/google/config";
import { signInSilent, getUserInfo } from "@/lib/google/gis";
import { readData as readGoogle } from "@/lib/google/sheets";
import { DashboardProvider } from "./dashboard-context";
import { TopBar } from "./top-bar";
import { QuickAdd } from "./quick-add";
import { KpiCards } from "./kpi-cards";
import { ExpenseDonut } from "./expense-donut";
import { SavingsTrend } from "./savings-trend";
import { CategoryBreakdown } from "./category-breakdown";
import { GoalsCard } from "./goals-card";
import { BudgetCard } from "./budget-card";
import { TransactionsTable } from "./transactions-table";

const emptySubscribe = () => () => {};

export function Dashboard() {
  // Detección de cliente SSR-safe (sin setState en efecto): false en el
  // servidor y en el primer render; true una vez hidratado en el cliente.
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const setHandle = useFinance((s) => s.setHandle);
  const setPending = useFinance((s) => s.setPending);
  const importData = useFinance((s) => s.importData);
  const googleId = useFinance((s) => s.googleId);
  const googleActive = useFinance((s) => s.googleActive);
  const activateGoogle = useFinance((s) => s.activateGoogle);

  // Reconexión silenciosa al archivo recordado (si el permiso sigue concedido).
  // El archivo es la fuente de verdad: se LEE antes de habilitar escrituras,
  // para no sobrescribirlo con un estado local desactualizado.
  useEffect(() => {
    if (!isClient || !fsSupported()) return;
    let cancelled = false;
    (async () => {
      const h = await loadHandle();
      if (!h || cancelled) return;
      const perm = await queryPermission(h);
      if (cancelled) return;
      if (perm === "granted") {
        try {
          const parsed = await readFileData(h);
          if (!cancelled && parsed.tx.length) importData(parsed);
        } catch {
          /* si no se puede leer, seguimos con los datos locales */
        }
        if (!cancelled) setHandle(h, h.name);
      } else {
        setPending(h, h.name);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isClient, setHandle, setPending, importData]);

  // Reconexión silenciosa a Google (si la sesión sigue válida en este navegador).
  // El Sheet en la nube es la fuente de verdad: se LEE antes de habilitar escrituras.
  useEffect(() => {
    if (!isClient || !googleId || googleActive || !googleConfigured()) return;
    let cancelled = false;
    (async () => {
      const ok = await signInSilent();
      if (!ok || cancelled) return; // queda pendiente → botón "Reconectar Google"
      const info = await getUserInfo().catch(() => null);
      try {
        const parsed = await readGoogle(googleId);
        if (!cancelled && (parsed.tx.length || parsed.hasConfig))
          importData(parsed);
      } catch {
        /* seguimos con los datos locales */
      }
      if (!cancelled)
        activateGoogle(info ? info.name || info.email : undefined);
    })();
    return () => {
      cancelled = true;
    };
  }, [isClient, googleId, googleActive, importData, activateGoogle]);

  // Vacía cualquier guardado pendiente al ocultar/cerrar la pestaña,
  // para no perder el último cambio (la ventana de debounce es de 700ms).
  useEffect(() => {
    const flush = () => {
      const s = useFinance.getState();
      if (s.handle || (s.googleActive && s.googleId)) void s.saveNow();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
    };
  }, []);

  if (!isClient) return <DashboardSkeleton />;

  return (
    <DashboardProvider>
      <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 sm:py-8">
        <TopBar />
        <QuickAdd />
        <KpiCards />
        <div className="grid gap-4 lg:grid-cols-2">
          <ExpenseDonut />
          <SavingsTrend />
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <CategoryBreakdown />
          <GoalsCard />
          <BudgetCard />
        </div>
        <TransactionsTable />
      </main>
    </DashboardProvider>
  );
}

function DashboardSkeleton() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 sm:py-8">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-9 w-72" />
      </div>
      <Skeleton className="h-20 w-full" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
      <Skeleton className="h-64 w-full" />
    </main>
  );
}
