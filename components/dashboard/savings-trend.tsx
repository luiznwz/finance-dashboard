"use client";

import { Area, AreaChart, CartesianGrid, LabelList, XAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { useFinance } from "@/lib/store";
import { trend } from "@/lib/finance";
import { money } from "@/lib/format";
import { useDashboard } from "./dashboard-context";
import { SectionCard } from "./section-card";

const config: ChartConfig = {
  value: { label: "Ahorro", color: "var(--chart-1)" },
};

export function SavingsTrend() {
  const tx = useFinance((s) => s.tx);
  const tipos = useFinance((s) => s.tipos);
  const { period } = useDashboard();
  const data = trend({ tx, tipos }, period);

  return (
    <SectionCard title="Evolución del ahorro">
      {data.length ? (
        <ChartContainer config={config} className="h-[230px] w-full">
          <AreaChart data={data} margin={{ left: 16, right: 18, top: 26 }}>
            <defs>
              <linearGradient id="fillAhorro" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--color-value)"
                  stopOpacity={0.35}
                />
                <stop
                  offset="100%"
                  stopColor="var(--color-value)"
                  stopOpacity={0.05}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              interval={0}
              minTickGap={0}
              className="text-[11px]"
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelKey="label"
                  formatter={(value) => (
                    <span className="font-bold tabular-nums">
                      {money(Number(value), 0)}
                    </span>
                  )}
                />
              }
            />
            <Area
              dataKey="value"
              type="monotone"
              stroke="var(--color-value)"
              strokeWidth={2.6}
              fill="url(#fillAhorro)"
              dot={{ r: 3, fill: "var(--color-value)", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="value"
                position="top"
                offset={10}
                className="fill-primary text-[10px] font-bold"
                formatter={(v) => money(Number(v), 0)}
              />
            </Area>
          </AreaChart>
        </ChartContainer>
      ) : (
        <p className="flex h-[230px] items-center justify-center text-sm text-muted-foreground">
          Sin datos suficientes.
        </p>
      )}
    </SectionCard>
  );
}
