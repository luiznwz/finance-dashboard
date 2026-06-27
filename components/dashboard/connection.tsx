"use client";

import { useState } from "react";
import {
  Link2,
  FilePlus2,
  Download,
  Check,
  Loader2,
  RefreshCw,
  Unplug,
  AlertCircle,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useFinance } from "@/lib/store";
import { readFileData } from "@/lib/persist-file";
import { downloadFile } from "@/lib/export";
import {
  fsSupported,
  pickExisting,
  pickNew,
  saveHandle,
  clearHandle,
  requestPermission,
} from "@/lib/fs-access";

function isAbort(e: unknown): boolean {
  return e instanceof DOMException && e.name === "AbortError";
}

export function Connection() {
  const handle = useFinance((s) => s.handle);
  const pendingHandle = useFinance((s) => s.pendingHandle);
  const fileName = useFinance((s) => s.fileName);
  const saveStatus = useFinance((s) => s.saveStatus);
  const importData = useFinance((s) => s.importData);
  const setHandle = useFinance((s) => s.setHandle);
  const disconnect = useFinance((s) => s.disconnect);
  const saveNow = useFinance((s) => s.saveNow);

  const [busy, setBusy] = useState(false);
  const supported = fsSupported();

  const onConnect = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const h = await pickExisting();
      const parsed = await readFileData(h);
      if (parsed.tx.length || parsed.hasConfig) importData(parsed);
      setHandle(h, h.name);
      await saveHandle(h);
      // Archivo vacío: adopta tus datos actuales escribiéndolos.
      if (!parsed.tx.length && !parsed.hasConfig) await saveNow();
      if (parsed.skipped > 0) {
        toast.warning(
          `${parsed.skipped} fila(s) con fecha no reconocida se omitieron`,
        );
      }
      toast.success(`Conectado · ${h.name}`);
    } catch (e) {
      if (!isAbort(e)) toast.error("No se pudo conectar al archivo");
    } finally {
      setBusy(false);
    }
  };

  const onCreate = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const h = await pickNew(); // sugiere Finanzas.xlsx por defecto
      setHandle(h, h.name);
      await saveHandle(h);
      await saveNow();
      toast.success(`Archivo creado · ${h.name}`);
    } catch (e) {
      if (!isAbort(e)) toast.error("No se pudo crear el archivo");
    } finally {
      setBusy(false);
    }
  };

  const onReconnect = async () => {
    if (!pendingHandle) return;
    const ok = await requestPermission(pendingHandle);
    if (ok) {
      try {
        const parsed = await readFileData(pendingHandle);
        if (parsed.tx.length || parsed.hasConfig) importData(parsed);
      } catch {
        /* seguimos con los datos locales si no se puede leer */
      }
      setHandle(pendingHandle, pendingHandle.name);
      toast.success(`Reconectado · ${pendingHandle.name}`);
    } else {
      toast.error("Permiso denegado");
    }
  };

  const onDisconnect = async () => {
    await clearHandle();
    disconnect();
  };

  const exportAs = (filename: string) => {
    const s = useFinance.getState();
    downloadFile(
      {
        tx: s.tx,
        tipos: s.tipos,
        categorias: s.categorias,
        metas: s.metas,
        presupuesto: s.presupuesto,
      },
      filename,
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {handle ? (
        <>
          <StatusPill status={saveStatus} name={fileName ?? ""} />
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-destructive"
            title="Desconectar"
            aria-label="Desconectar"
            onClick={onDisconnect}
          >
            <Unplug className="size-4" />
          </Button>
        </>
      ) : pendingHandle ? (
        <Button variant="outline" size="sm" className="gap-1.5" onClick={onReconnect}>
          <RefreshCw className="size-4" />
          Reconectar · {fileName}
        </Button>
      ) : supported ? (
        <>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={busy}
            onClick={onConnect}
          >
            <Link2 className="size-4" />
            Conectar
          </Button>
          <Button
            size="sm"
            className="gap-1.5"
            disabled={busy}
            onClick={onCreate}
          >
            <FilePlus2 className="size-4" />
            <span className="hidden sm:inline">Crear archivo</span>
          </Button>
        </>
      ) : (
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <AlertCircle className="size-3.5" />
          <span className="hidden md:inline">
            Auto-guardado solo en Chrome/Edge
          </span>
        </span>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-muted-foreground"
              title="Descargar una copia"
            />
          }
        >
          <Download className="size-4" />
          <span className="hidden sm:inline">Exportar</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => exportAs("Finanzas.xlsx")}>
            <FileSpreadsheet className="size-4" /> Excel (.xlsx)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => exportAs("Finanzas.csv")}>
            <FileText className="size-4" /> CSV (.csv)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function StatusPill({
  status,
  name,
}: {
  status: "idle" | "saving" | "saved" | "error";
  name: string;
}) {
  const map = {
    idle: { cls: "bg-muted text-muted-foreground", icon: <Check className="size-3.5" />, tx: "Conectado" },
    saving: {
      cls: "bg-warn/15 text-warn-strong",
      icon: <Loader2 className="size-3.5 animate-spin" />,
      tx: "Guardando",
    },
    saved: {
      cls: "bg-income/15 text-income-strong",
      icon: <Check className="size-3.5" />,
      tx: "Guardado",
    },
    error: {
      cls: "bg-destructive/12 text-destructive",
      icon: <AlertCircle className="size-3.5" />,
      tx: "Error",
    },
  }[status];

  return (
    <span
      className={cn(
        "inline-flex max-w-[210px] items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold",
        map.cls,
      )}
      title={`${map.tx} · ${name}`}
    >
      {map.icon}
      <span className="truncate">
        {map.tx} · {name}
      </span>
    </span>
  );
}
