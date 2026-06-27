"use client";

import { useState } from "react";
import { Settings2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFinance } from "@/lib/store";
import type { Nature } from "@/lib/types";
import { EditableNumber } from "./editable-number";

function Chip({ children, onRemove }: { children: React.ReactNode; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border bg-secondary/60 py-1 pl-3 pr-1.5 text-[13px] font-medium">
      {children}
      <button
        type="button"
        onClick={onRemove}
        className="grid size-4 place-items-center rounded-full bg-primary/10 text-primary transition-colors hover:bg-primary/20"
        aria-label="Eliminar"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}

export function ManageDialog() {
  const tipos = useFinance((s) => s.tipos);
  const categorias = useFinance((s) => s.categorias);
  const metas = useFinance((s) => s.metas);
  const addTipo = useFinance((s) => s.addTipo);
  const deleteTipo = useFinance((s) => s.deleteTipo);
  const addCategoria = useFinance((s) => s.addCategoria);
  const deleteCategoria = useFinance((s) => s.deleteCategoria);
  const addMeta = useFinance((s) => s.addMeta);
  const updateMeta = useFinance((s) => s.updateMeta);
  const deleteMeta = useFinance((s) => s.deleteMeta);

  const removeTipo = (i: number, nombre: string) => {
    const used = useFinance.getState().tx.some((t) => t.t === nombre);
    if (
      used &&
      !confirm(
        `Hay movimientos con el tipo "${nombre}". Si lo eliminas, esos movimientos pasarán a contarse como Gasto. ¿Eliminar de todas formas?`,
      )
    )
      return;
    deleteTipo(i);
  };

  const [ntNombre, setNtNombre] = useState("");
  const [ntNat, setNtNat] = useState<Nature>("Gasto");
  const [ncNombre, setNcNombre] = useState("");
  const [nmNombre, setNmNombre] = useState("");
  const [nmObj, setNmObj] = useState("");

  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="outline" size="sm" className="gap-1.5" />}
      >
        <Settings2 className="size-4" />
        <span className="hidden sm:inline">Administrar</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Administrar</DialogTitle>
          <DialogDescription>
            Tipos, categorías y metas de ahorro.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="tipos">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="tipos">Tipos</TabsTrigger>
            <TabsTrigger value="categorias">Categorías</TabsTrigger>
            <TabsTrigger value="metas">Metas</TabsTrigger>
          </TabsList>

          {/* TIPOS */}
          <TabsContent value="tipos" className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Cada tipo cuenta como Ingreso o Gasto.
            </p>
            <div className="flex flex-wrap gap-2">
              {tipos.length ? (
                tipos.map((t, i) => (
                  <Chip key={t.n} onRemove={() => removeTipo(i, t.n)}>
                    {t.n}{" "}
                    <span className="text-[10px] font-bold uppercase text-muted-foreground">
                      {t.nat}
                    </span>
                  </Chip>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">Sin tipos</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={ntNombre}
                onChange={(e) => setNtNombre(e.target.value)}
                placeholder="Nuevo tipo (ej. Inversión)"
                className="min-w-[160px] flex-1"
              />
              <Select
                value={ntNat}
                onValueChange={(v) => v && setNtNat(v as Nature)}
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Gasto">como Gasto</SelectItem>
                  <SelectItem value="Ingreso">como Ingreso</SelectItem>
                </SelectContent>
              </Select>
              <Button
                size="sm"
                onClick={() => {
                  const n = ntNombre.trim();
                  if (!n) return;
                  addTipo({ n, nat: ntNat });
                  setNtNombre("");
                }}
              >
                Agregar
              </Button>
            </div>
          </TabsContent>

          {/* CATEGORÍAS */}
          <TabsContent value="categorias" className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {categorias.length ? (
                categorias.map((c, i) => (
                  <Chip key={c} onRemove={() => deleteCategoria(i)}>
                    {c}
                  </Chip>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">
                  Sin categorías
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Input
                value={ncNombre}
                onChange={(e) => setNcNombre(e.target.value)}
                placeholder="Nueva categoría"
                className="flex-1"
              />
              <Button
                size="sm"
                onClick={() => {
                  const n = ncNombre.trim();
                  if (!n) return;
                  addCategoria(n);
                  setNcNombre("");
                }}
              >
                Agregar
              </Button>
            </div>
          </TabsContent>

          {/* METAS */}
          <TabsContent value="metas" className="space-y-3">
            <div className="space-y-2">
              {metas.length ? (
                metas.map((m, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      value={m.nombre}
                      onChange={(e) => updateMeta(i, { nombre: e.target.value })}
                      className="h-8 flex-1"
                    />
                    <EditableNumber
                      value={m.objetivo}
                      onCommit={(n) => updateMeta(i, { objetivo: n })}
                      className="h-8 w-28"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-destructive"
                      aria-label="Eliminar meta"
                      onClick={() => deleteMeta(i)}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">Sin metas</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={nmNombre}
                onChange={(e) => setNmNombre(e.target.value)}
                placeholder="Nueva meta"
                className="min-w-[140px] flex-1"
              />
              <Input
                type="number"
                value={nmObj}
                onChange={(e) => setNmObj(e.target.value)}
                placeholder="Objetivo L"
                className="w-[120px]"
              />
              <Button
                size="sm"
                onClick={() => {
                  const n = nmNombre.trim();
                  if (!n) return;
                  addMeta({ nombre: n, objetivo: Number(nmObj) || 0 });
                  setNmNombre("");
                  setNmObj("");
                }}
              >
                Agregar
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
