"use client";

import { TrendingUp, TrendingDown, PiggyBank, Percent } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useFinance } from "@/lib/store";
import { compute } from "@/lib/finance";
import { money, pct } from "@/lib/format";
import { useDashboard } from "./dashboard-context";
import { cn } from "@/lib/utils";

interface KpiProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone: string; // text color class
  chip: string; // bg color class for the icon chip
}

function Kpi({ label, value, icon, tone, chip }: KpiProps) {
  return (
    <Card className="flex flex-row items-center gap-3 p-4">
      <div
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-xl",
          chip,
        )}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          {label}
        </div>
        <div className={cn("truncate text-xl font-extrabold tracking-tight", tone)}>
          {value}
        </div>
      </div>
    </Card>
  );
}

export function KpiCards() {
  const tx = useFinance((s) => s.tx);
  const tipos = useFinance((s) => s.tipos);
  const { period } = useDashboard();
  const d = compute({ tx, tipos }, period);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Kpi
        label="Ingresos"
        value={money(d.ing)}
        tone="text-income-strong"
        chip="bg-income/10"
        icon={<TrendingUp className="size-5 text-income" />}
      />
      <Kpi
        label="Gastos"
        value={money(d.gas)}
        tone="text-expense"
        chip="bg-expense/10"
        icon={<TrendingDown className="size-5 text-expense" />}
      />
      <Kpi
        label="Ahorro"
        value={money(d.aho)}
        tone="text-savings"
        chip="bg-savings/10"
        icon={<PiggyBank className="size-5 text-savings" />}
      />
      <Kpi
        label="% de ahorro"
        value={pct(d.pc, 1)}
        tone="text-warn-strong"
        chip="bg-warn/10"
        icon={<Percent className="size-5 text-warn" />}
      />
    </div>
  );
}
