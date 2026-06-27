"use client";

import { useId, useState } from "react";
import { Plus, Check, X } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFinance } from "@/lib/store";
import { periodOf, todayISO } from "@/lib/format";
import { useDashboard } from "./dashboard-context";

export function QuickAdd() {
  const tipos = useFinance((s) => s.tipos);
  const categorias = useFinance((s) => s.categorias);
  const addTx = useFinance((s) => s.addTx);
  const updateTx = useFinance((s) => s.updateTx);
  const { editId, setEditId, setPeriod } = useDashboard();

  const baseId = useId();
  const ids = {
    fecha: `${baseId}-fecha`,
    tipo: `${baseId}-tipo`,
    cat: `${baseId}-cat`,
    desc: `${baseId}-desc`,
    monto: `${baseId}-monto`,
    list: `${baseId}-list`,
  };
  const [fecha, setFecha] = useState(todayISO());
  const [tipo, setTipo] = useState("");
  const [cat, setCat] = useState("");
  const [desc, setDesc] = useState("");
  const [monto, setMonto] = useState("");

  // Tipo válido por defecto (ajuste en render, no en efecto).
  if (tipos.length && (!tipo || !tipos.some((t) => t.n === tipo))) {
    setTipo(tipos[0].n);
  }

  // Cargar los valores del movimiento al entrar en modo edición.
  const [loadedEditId, setLoadedEditId] = useState<string | null>(null);
  if (editId !== loadedEditId) {
    setLoadedEditId(editId);
    if (editId) {
      const t = useFinance.getState().tx.find((x) => x.id === editId);
      if (t) {
        setFecha(t.f);
        setTipo(t.t);
        setCat(t.c);
        setDesc(t.d ?? "");
        setMonto(String(t.m));
      }
    }
  }

  const reset = () => {
    setEditId(null);
    setDesc("");
    setMonto("");
  };

  const submit = () => {
    const m = parseFloat(monto);
    if (!fecha) return toast.error("Elige una fecha.");
    if (!cat.trim()) return toast.error("Escribe o elige una categoría.");
    if (!(m > 0)) return toast.error("Escribe un monto válido.");

    const payload = { f: fecha, t: tipo, c: cat.trim(), d: desc.trim(), m };
    if (editId) {
      updateTx(editId, payload);
      toast.success("Movimiento actualizado");
    } else {
      addTx(payload);
      toast.success("Movimiento agregado");
    }
    setPeriod(periodOf(fecha));
    reset();
  };

  return (
    <Card className="p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <Field label="Fecha" htmlFor={ids.fecha}>
          <Input
            id={ids.fecha}
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="w-[150px]"
          />
        </Field>

        <Field label="Tipo" htmlFor={ids.tipo}>
          <Select value={tipo} onValueChange={(v) => setTipo(v ?? "")}>
            <SelectTrigger id={ids.tipo} className="w-[150px]">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              {tipos.map((t) => (
                <SelectItem key={t.n} value={t.n}>
                  {t.n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Categoría" htmlFor={ids.cat}>
          <Input
            id={ids.cat}
            list={ids.list}
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            placeholder="elige o escribe"
            className="w-[170px]"
          />
          <datalist id={ids.list}>
            {categorias.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>

        <Field label="Descripción" htmlFor={ids.desc} className="min-w-[140px] flex-1">
          <Input
            id={ids.desc}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="opcional"
          />
        </Field>

        <Field label="Monto (L)" htmlFor={ids.monto}>
          <Input
            id={ids.monto}
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            placeholder="0.00"
            className="w-[120px]"
          />
        </Field>

        <Button type="submit" className="gap-1.5">
          {editId ? (
            <>
              <Check className="size-4" /> Guardar
            </>
          ) : (
            <>
              <Plus className="size-4" /> Agregar
            </>
          )}
        </Button>

        {editId && (
          <Button
            type="button"
            variant="outline"
            onClick={reset}
            className="gap-1.5"
          >
            <X className="size-4" /> Cancelar
          </Button>
        )}
      </form>
    </Card>
  );
}

function Field({
  label,
  htmlFor,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <Label
        htmlFor={htmlFor}
        className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground"
      >
        {label}
      </Label>
      {children}
    </div>
  );
}
