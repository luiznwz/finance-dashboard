"use client";

import { useMemo } from "react";
import { Label, Pie, PieChart } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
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

export function ExpenseDonut() {
  const tx = useFinance((s) => s.tx);
  const tipos = useFinance((s) => s.tipos);
  const { period } = useDashboard();
  const d = compute({ tx, tipos }, period);

  const entries = sortedEntries(d.byTipo);
  const data = useMemo(
    () =>
      entries.map((e, i) => ({
        name: e[0],
        value: e[1],
        fill: PALETTE[i % PALETTE.length],
      })),
    [entries],
  );

  const config = useMemo<ChartConfig>(
    () =>
      Object.fromEntries(entries.map(([name]) => [name, { label: name }])),
    [entries],
  );

  const total = d.gas;

  return (
    <SectionCard title="Distribución de gastos">
      {data.length ? (
        <>
          <ChartContainer
            config={config}
            className="mx-auto aspect-square w-full max-w-[230px]"
          >
            <PieChart>
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    hideLabel
                    formatter={(value, name) => (
                      <div className="flex w-full items-center justify-between gap-3">
                        <span className="text-muted-foreground">{name}</span>
                        <span className="font-bold tabular-nums">
                          {money(Number(value), 0)}
                        </span>
                      </div>
                    )}
                  />
                }
              />
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={62}
                outerRadius={95}
                strokeWidth={3}
                paddingAngle={2}
                isAnimationActive={false}
              >
                <Label
                  content={({ viewBox }) => {
                    if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                      return (
                        <text
                          x={viewBox.cx}
                          y={viewBox.cy}
                          textAnchor="middle"
                          dominantBaseline="middle"
                        >
                          <tspan
                            x={viewBox.cx}
                            y={(viewBox.cy ?? 0) - 8}
                            className="fill-muted-foreground text-[11px] font-semibold"
                          >
                            Gastos
                          </tspan>
                          <tspan
                            x={viewBox.cx}
                            y={(viewBox.cy ?? 0) + 12}
                            className="fill-foreground text-base font-extrabold"
                          >
                            {money(total, 0)}
                          </tspan>
                        </text>
                      );
                    }
                    return null;
                  }}
                />
              </Pie>
            </PieChart>
          </ChartContainer>

          <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1.5">
            {entries.map(([name, val], i) => (
              <div
                key={name}
                className="flex items-center gap-1.5 text-[11px] font-medium"
              >
                <span
                  className="size-2.5 rounded-[3px]"
                  style={{ background: PALETTE[i % PALETTE.length] }}
                />
                {name} · {money(val, 0)} ({total ? pct(val / total, 0) : "0%"})
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="flex h-[230px] items-center justify-center text-sm text-muted-foreground">
          Sin gastos este mes.
        </p>
      )}
    </SectionCard>
  );
}
