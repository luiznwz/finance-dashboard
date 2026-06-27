/**
 * Capa de acceso al sistema de archivos (File System Access API).
 * Permite conectar un archivo .csv real y guardar en él automáticamente.
 * Funciona en Chrome / Edge. El handle se recuerda entre sesiones con IndexedDB.
 */

type PermissionState = "granted" | "denied" | "prompt";

type HandleWithPerms = FileSystemFileHandle & {
  queryPermission?: (d: { mode: "read" | "readwrite" }) => Promise<PermissionState>;
  requestPermission?: (d: { mode: "read" | "readwrite" }) => Promise<PermissionState>;
};

const PICKER_TYPES = [
  {
    description: "Excel o CSV",
    accept: {
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "application/vnd.ms-excel": [".xls"],
      "text/csv": [".csv"],
    } as Record<string, string[]>,
  },
];

/** ¿El navegador soporta guardar directamente en un archivo? */
export function fsSupported(): boolean {
  return typeof window !== "undefined" && "showSaveFilePicker" in window;
}

/* -------------------------- IndexedDB para el handle -------------------------- */

const DB_NAME = "finance-dashboard";
const STORE = "handles";
const KEY = "csv-handle";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveHandle(handle: FileSystemFileHandle): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(handle, KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    /* IndexedDB no disponible: el handle simplemente no se recuerda. */
  }
}

export async function loadHandle(): Promise<FileSystemFileHandle | null> {
  try {
    const db = await openDb();
    const handle = await new Promise<FileSystemFileHandle | null>(
      (resolve, reject) => {
        const tx = db.transaction(STORE, "readonly");
        const req = tx.objectStore(STORE).get(KEY);
        req.onsuccess = () => resolve((req.result as FileSystemFileHandle) ?? null);
        req.onerror = () => reject(req.error);
      },
    );
    db.close();
    return handle;
  } catch {
    return null;
  }
}

export async function clearHandle(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    /* noop */
  }
}

/* ------------------------------- Permisos ------------------------------- */

export async function queryPermission(
  handle: FileSystemFileHandle,
): Promise<PermissionState> {
  const h = handle as HandleWithPerms;
  if (!h.queryPermission) return "prompt";
  return h.queryPermission({ mode: "readwrite" });
}

export async function requestPermission(
  handle: FileSystemFileHandle,
): Promise<boolean> {
  const h = handle as HandleWithPerms;
  if ((await queryPermission(handle)) === "granted") return true;
  if (!h.requestPermission) return false;
  return (await h.requestPermission({ mode: "readwrite" })) === "granted";
}

/* ------------------------------- Pickers ------------------------------- */

export async function pickExisting(): Promise<FileSystemFileHandle> {
  const picker = (
    window as unknown as {
      showOpenFilePicker: (o: unknown) => Promise<FileSystemFileHandle[]>;
    }
  ).showOpenFilePicker;
  const [handle] = await picker({ types: PICKER_TYPES, multiple: false });
  return handle;
}

export async function pickNew(
  suggestedName = "Finanzas.xlsx",
): Promise<FileSystemFileHandle> {
  const picker = (
    window as unknown as {
      showSaveFilePicker: (o: unknown) => Promise<FileSystemFileHandle>;
    }
  ).showSaveFilePicker;
  return picker({ suggestedName, types: PICKER_TYPES });
}

/* ------------------------------- I/O ------------------------------- */

export async function readHandle(handle: FileSystemFileHandle): Promise<string> {
  const file = await handle.getFile();
  return file.text();
}

export async function writeHandle(
  handle: FileSystemFileHandle,
  data: Blob | string,
): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(
    typeof data === "string" ? new Blob([data], { type: "text/csv" }) : data,
  );
  await writable.close();
}
