"use client";

import { useFinance } from "@/lib/store";
import { compute, sortedEntries } from "@/lib/finance";
import { money, pct } from "@/lib/format";
import { useDashboard } from "./dashboard-context";
import { SectionCard } from "./section-card";

const PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
];

export function CategoryBreakdown() {
  const tx = useFinance((s) => s.tx);
  const tipos = useFinance((s) => s.tipos);
  const { period } = useDashboard();
  const d = compute({ tx, tipos }, period);
  const entries = sortedEntries(d.cats);
  const max = Math.max(1, ...entries.map((e) => e[1]));

  return (
    <SectionCard title="Gastos por categoría">
      {entries.length ? (
        <div className="space-y-3">
          {entries.map(([name, val], i) => (
            <div key={name} className="flex items-center gap-3">
              <div className="w-24 shrink-0 truncate text-[13px]">{name}</div>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{
                    width: `${((val / max) * 100).toFixed(0)}%`,
                    background: PALETTE[i % PALETTE.length],
                  }}
                />
              </div>
              <div className="w-28 shrink-0 text-right text-xs font-bold tabular-nums">
                {money(val, 0)}{" "}
                <span className="font-medium text-muted-foreground">
                  {d.gas ? pct(val / d.gas, 0) : "0%"}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Sin gastos este mes.
        </p>
      )}
    </SectionCard>
  );
}
