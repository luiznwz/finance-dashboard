"use client";

import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useFinance } from "@/lib/store";
import { natOf } from "@/lib/finance";
import { money, fmtDate, periodOf } from "@/lib/format";
import { useDashboard } from "./dashboard-context";
import { SectionCard } from "./section-card";
import { cn } from "@/lib/utils";

export function TransactionsTable() {
  const tx = useFinance((s) => s.tx);
  const tipos = useFinance((s) => s.tipos);
  const deleteTx = useFinance((s) => s.deleteTx);
  const clearTx = useFinance((s) => s.clearTx);
  const { period, setEditId } = useDashboard();

  const rows = tx
    .filter((t) => periodOf(t.f) === period)
    .sort((a, b) => b.f.localeCompare(a.f));

  return (
    <SectionCard
      title="Movimientos del mes"
      action={
        rows.length > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs text-muted-foreground hover:text-destructive"
            onClick={() => {
              if (confirm("¿Borrar TODOS los movimientos de todos los meses?")) {
                clearTx();
                toast.success("Movimientos borrados");
              }
            }}
          >
            Borrar todo
          </Button>
        ) : undefined
      }
    >
      <div className="max-h-[360px] overflow-auto">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Fecha</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead className="text-right">Monto</TableHead>
              <TableHead className="w-px" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((t) => {
                const inc = natOf(tipos, t.t) === "Ingreso";
                return (
                  <TableRow key={t.id}>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {fmtDate(t.f)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold",
                          inc
                            ? "bg-income/15 text-income-strong"
                            : "bg-secondary text-secondary-foreground",
                        )}
                      >
                        {t.t}
                      </span>
                    </TableCell>
                    <TableCell>{t.c}</TableCell>
                    <TableCell className="max-w-[180px] truncate text-muted-foreground">
                      {t.d || "—"}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-bold tabular-nums",
                        inc ? "text-income" : "text-expense",
                      )}
                    >
                      {inc ? "+" : "−"}
                      {money(t.m).slice(2)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-primary"
                        aria-label="Editar"
                        onClick={() => {
                          setEditId(t.id);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        aria-label="Eliminar"
                        onClick={() => {
                          deleteTx(t.id);
                          toast.success("Movimiento eliminado");
                        }}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={6}
                  className="py-8 text-center text-muted-foreground"
                >
                  Sin movimientos este mes. Agrega uno arriba.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </SectionCard>
  );
}
