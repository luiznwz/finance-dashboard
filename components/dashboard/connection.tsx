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
  Cloud,
  ExternalLink,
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
import { googleConfigured } from "@/lib/google/config";
import { signIn, signOut, getUserInfo } from "@/lib/google/gis";
import {
  createSpreadsheet,
  findSpreadsheet,
  readData,
  sheetUrl,
} from "@/lib/google/sheets";

function isAbort(e: unknown): boolean {
  return e instanceof DOMException && e.name === "AbortError";
}

/** Traduce el error de Google a un mensaje accionable. */
function googleErr(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (/access_denied/i.test(m))
    return "acceso denegado — publica la app (o agrégate como test user)";
  if (/disabled|has not been used|SERVICE_DISABLED|not.*enabled/i.test(m))
    return "habilita Google Sheets API y Drive API en el proyecto";
  if (/origin|invalid_client|idpiframe/i.test(m))
    return "origen no autorizado en el cliente OAuth";
  if (/popup|closed|cancel|interaction|abort|flow/i.test(m))
    return "ventana cerrada antes de terminar";
  return m.slice(0, 140) || "error desconocido";
}

export function Connection() {
  const handle = useFinance((s) => s.handle);
  const pendingHandle = useFinance((s) => s.pendingHandle);
  const fileName = useFinance((s) => s.fileName);
  const googleId = useFinance((s) => s.googleId);
  const googleActive = useFinance((s) => s.googleActive);
  const googleUser = useFinance((s) => s.googleUser);
  const saveStatus = useFinance((s) => s.saveStatus);
  const importData = useFinance((s) => s.importData);
  const setHandle = useFinance((s) => s.setHandle);
  const disconnect = useFinance((s) => s.disconnect);
  const setGoogle = useFinance((s) => s.setGoogle);
  const activateGoogle = useFinance((s) => s.activateGoogle);
  const clearGoogle = useFinance((s) => s.clearGoogle);
  const saveNow = useFinance((s) => s.saveNow);

  const [busy, setBusy] = useState(false);
  const supported = fsSupported();
  const hasGoogle = googleConfigured();

  /* ----------------------------- Google nube ----------------------------- */

  const onConnectGoogle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await signIn();
      const info = await getUserInfo().catch(() => null);
      const user = info ? info.name || info.email : null;
      let id = useFinance.getState().googleId;
      let imported = false;
      if (!id) id = await findSpreadsheet();
      if (id) {
        const parsed = await readData(id);
        if (parsed.tx.length || parsed.hasConfig) {
          importData(parsed);
          imported = true;
        }
      } else {
        id = await createSpreadsheet();
      }
      setGoogle(id, user);
      if (!imported) await saveNow(); // hoja nueva/vacía: sube tus datos
      toast.success(user ? `Conectado · ${user}` : "Conectado a Google Sheets");
    } catch (e) {
      console.error("Google connect:", e);
      toast.error("No se pudo conectar: " + googleErr(e));
    } finally {
      setBusy(false);
    }
  };

  const onReconnectGoogle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await signIn();
      const info = await getUserInfo().catch(() => null);
      const user = info ? info.name || info.email : null;
      const id = useFinance.getState().googleId;
      if (id) {
        try {
          const parsed = await readData(id);
          if (parsed.tx.length || parsed.hasConfig) importData(parsed);
        } catch {
          /* seguimos con los datos locales */
        }
      }
      activateGoogle(user);
      toast.success(user ? `Reconectado · ${user}` : "Reconectado a Google Sheets");
    } catch (e) {
      console.error("Google reconnect:", e);
      toast.error("No se pudo reconectar: " + googleErr(e));
    } finally {
      setBusy(false);
    }
  };

  const onDisconnectGoogle = () => {
    signOut();
    clearGoogle();
  };

  const onOpenSheets = () => {
    const id = useFinance.getState().googleId;
    if (id) window.open(sheetUrl(id), "_blank", "noopener");
  };

  /* ----------------------------- Archivo local --------------------------- */

  const onConnect = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const h = await pickExisting();
      const parsed = await readFileData(h);
      if (parsed.tx.length || parsed.hasConfig) importData(parsed);
      setHandle(h, h.name);
      await saveHandle(h);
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
      const h = await pickNew();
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

  /* -------------------------------- Render ------------------------------- */

  let connectionUi: React.ReactNode;
  if (googleActive) {
    connectionUi = (
      <>
        <StatusPill
          status={saveStatus}
          name={googleUser ?? "Google Sheets"}
          icon={<Cloud className="size-3.5" />}
        />
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-muted-foreground"
          onClick={onOpenSheets}
          title="Abrir en Google Sheets"
        >
          <ExternalLink className="size-4" />
          <span className="hidden sm:inline">Abrir Sheets</span>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground hover:text-destructive"
          title="Desconectar"
          aria-label="Desconectar de Google"
          onClick={onDisconnectGoogle}
        >
          <Unplug className="size-4" />
        </Button>
      </>
    );
  } else if (googleId) {
    connectionUi = (
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5"
        disabled={busy}
        onClick={onReconnectGoogle}
      >
        <RefreshCw className="size-4" />
        Reconectar Google
      </Button>
    );
  } else if (handle) {
    connectionUi = (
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
    );
  } else if (pendingHandle) {
    connectionUi = (
      <Button variant="outline" size="sm" className="gap-1.5" onClick={onReconnect}>
        <RefreshCw className="size-4" />
        Reconectar · {fileName}
      </Button>
    );
  } else {
    connectionUi = (
      <>
        {hasGoogle && (
          <Button
            size="sm"
            className="gap-1.5"
            disabled={busy}
            onClick={onConnectGoogle}
          >
            <Cloud className="size-4" />
            Conectar Google
          </Button>
        )}
        {supported && (
          <>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={busy}
              onClick={onCreate}
            >
              <FilePlus2 className="size-4" />
              <span className="hidden sm:inline">Crear archivo</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-muted-foreground"
              disabled={busy}
              onClick={onConnect}
              title="Conectar un archivo Excel/CSV existente"
            >
              <Link2 className="size-4" />
              <span className="hidden md:inline">Conectar archivo</span>
            </Button>
          </>
        )}
        {!supported && !hasGoogle && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <AlertCircle className="size-3.5" />
            <span className="hidden md:inline">
              Auto-guardado solo en Chrome/Edge
            </span>
          </span>
        )}
      </>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {connectionUi}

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
  icon,
}: {
  status: "idle" | "saving" | "saved" | "error";
  name: string;
  icon?: React.ReactNode;
}) {
  const map = {
    idle: {
      cls: "bg-muted text-muted-foreground",
      icon: icon ?? <Check className="size-3.5" />,
      tx: "Conectado",
    },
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
