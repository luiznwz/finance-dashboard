"use client";

import { Check } from "lucide-react";
import { useFinance } from "@/lib/store";
import { compute } from "@/lib/finance";
import { money, pct } from "@/lib/format";
import { useDashboard } from "./dashboard-context";
import { SectionCard, Meter } from "./section-card";
import { EditableNumber } from "./editable-number";

export function BudgetCard() {
  const tx = useFinance((s) => s.tx);
  const tipos = useFinance((s) => s.tipos);
  const presupuesto = useFinance((s) => s.presupuesto);
  const setPresupuesto = useFinance((s) => s.setPresupuesto);
  const { period } = useDashboard();
  const d = compute({ tx, tipos }, period);

  const gastoProg = presupuesto.gastos ? d.gas / presupuesto.gastos : 0;
  const enMeta = d.pc >= presupuesto.metaAhorro;

  return (
    <SectionCard title="Control de presupuesto">
      <div className="space-y-5">
        {/* Presupuesto de gastos */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold">
              Presupuesto de gastos
            </span>
            <span className="text-xs font-bold text-expense">
              {pct(gastoProg, 1)}
            </span>
          </div>
          <Meter value={gastoProg} color="var(--expense)" />
          <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted-foreground">
            {money(d.gas, 0)} de
            <EditableNumber
              value={presupuesto.gastos}
              onCommit={(n) => setPresupuesto({ gastos: n })}
            />
          </div>
        </div>

        {/* Meta de ahorro */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
              Ahorro · meta
              <EditableNumber
                value={Math.round(presupuesto.metaAhorro * 1000) / 10}
                onCommit={(n) => setPresupuesto({ metaAhorro: n / 100 })}
                className="w-14"
              />
              %
            </span>
            <span className="text-xs font-bold text-income-strong">
              {pct(d.pc, 1)}
            </span>
          </div>
          <Meter value={d.pc} color="var(--income)" />
          <div className="text-[11.5px] text-muted-foreground">
            {money(d.aho, 0)} de {money(d.ing, 0)}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[12px] font-medium">
          {enMeta ? (
            <>
              <Check className="size-4 text-income-strong" />
              <span className="text-income-strong">Vas por buen camino</span>
            </>
          ) : (
            <span className="text-muted-foreground">
              Ajusta tus gastos para llegar a la meta
            </span>
          )}
        </div>
      </div>
    </SectionCard>
  );
}
