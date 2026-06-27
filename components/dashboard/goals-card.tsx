"use client";

import { useFinance } from "@/lib/store";
import { money, pct } from "@/lib/format";
import { SectionCard, Meter } from "./section-card";
import { EditableNumber } from "./editable-number";

const MCOL = [
  "var(--chart-5)", // verde
  "var(--chart-1)", // violeta
  "var(--chart-3)", // azul
  "var(--chart-2)", // rosa
  "var(--chart-4)", // naranja
  "var(--chart-6)",
];

export function GoalsCard() {
  const metas = useFinance((s) => s.metas);
  const updateMeta = useFinance((s) => s.updateMeta);

  return (
    <SectionCard title="Mis metas de ahorro">
      {metas.length ? (
        <div className="space-y-4">
          {metas.map((m, i) => {
            const prog = m.objetivo ? Math.min(1, m.ahorrado / m.objetivo) : 0;
            const falta = Math.max(0, m.objetivo - m.ahorrado);
            const col = MCOL[i % MCOL.length];
            return (
              <div key={`${m.nombre}-${i}`} className="space-y-2">
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-[3px]"
                    style={{ background: col }}
                  />
                  <span className="flex-1 truncate text-[13px] font-semibold">
                    {m.nombre}
                  </span>
                  <span
                    className="text-[13px] font-extrabold"
                    style={{ color: col }}
                  >
                    {pct(prog, 0)}
                  </span>
                </div>
                <Meter value={prog} color={col} className="h-2" />
                <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted-foreground">
                  Ahorrado
                  <EditableNumber
                    value={m.ahorrado}
                    onCommit={(n) => updateMeta(i, { ahorrado: n })}
                  />
                  de <b className="text-foreground">{money(m.objetivo, 0)}</b> ·
                  Falta {money(falta, 0)}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Crea metas en «Administrar».
        </p>
      )}
    </SectionCard>
  );
}
