"use client";

import { CalendarDays } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { labelOf } from "@/lib/format";
import { useDashboard } from "./dashboard-context";
import { Connection } from "./connection";
import { ManageDialog } from "./manage-dialog";

export function TopBar() {
  const { period, periods, setPeriod } = useDashboard();

  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Dashboard Financiero
        </h1>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          Control de ingresos, gastos y ahorros
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={period ?? ""}
          onValueChange={(v) => {
            if (v) setPeriod(v);
          }}
          disabled={!periods.length}
        >
          <SelectTrigger className="w-[168px] font-semibold text-primary">
            <CalendarDays className="size-4 text-muted-foreground" />
            <SelectValue placeholder="Mes" />
          </SelectTrigger>
          <SelectContent>
            {periods.map((p) => (
              <SelectItem key={p} value={p}>
                {labelOf(p)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <ManageDialog />
        <Connection />
      </div>
    </header>
  );
}
