import { GOOGLE_CLIENT_ID, GOOGLE_SCOPE } from "./config";

/**
 * Manejo del token OAuth con Google Identity Services (GIS), 100% en el
 * navegador (sin servidor). El token vive en memoria y se refresca solo.
 */

interface TokenResponse {
  access_token: string;
  expires_in: number;
  error?: string;
}

interface TokenClient {
  callback: (resp: TokenResponse) => void;
  requestAccessToken: (opts?: { prompt?: "" | "consent" | "none" }) => void;
}

interface GoogleOAuth {
  oauth2: {
    initTokenClient: (cfg: {
      client_id: string;
      scope: string;
      callback: (resp: TokenResponse) => void;
    }) => TokenClient;
    revoke: (token: string, done?: () => void) => void;
  };
}

function gapi(): GoogleOAuth | null {
  const g = (window as unknown as { google?: { accounts?: GoogleOAuth } }).google;
  return g?.accounts ?? null;
}

let scriptPromise: Promise<void> | null = null;
function loadGis(): Promise<void> {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    if (gapi()) return resolve();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("No se pudo cargar Google Identity"));
    document.head.appendChild(s);
  });
  return scriptPromise;
}

let tokenClient: TokenClient | null = null;
let token: string | null = null;
let expiresAt = 0;

async function ensureClient(): Promise<TokenClient> {
  await loadGis();
  const accounts = gapi();
  if (!accounts) throw new Error("Google Identity no disponible");
  if (!tokenClient) {
    tokenClient = accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: GOOGLE_SCOPE,
      callback: () => {},
    });
  }
  return tokenClient;
}

function requestToken(prompt: "" | "consent"): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!tokenClient) return reject(new Error("Sin token client"));
    tokenClient.callback = (resp) => {
      if (resp.error || !resp.access_token) {
        return reject(new Error(resp.error || "Sin token"));
      }
      token = resp.access_token;
      expiresAt = Date.now() + (resp.expires_in - 60) * 1000;
      resolve(token);
    };
    try {
      tokenClient.requestAccessToken({ prompt });
    } catch (e) {
      reject(e);
    }
  });
}

/** Inicia sesión con el consentimiento (gesto del usuario). */
export async function signIn(): Promise<void> {
  await ensureClient();
  await requestToken("consent");
}

/** Intenta obtener un token en silencio (sin popup); falla si hace falta consentir. */
export async function signInSilent(): Promise<boolean> {
  try {
    await ensureClient();
    await requestToken("");
    return true;
  } catch {
    return false;
  }
}

/** Devuelve un token válido, refrescándolo en silencio si expiró. */
export async function getToken(): Promise<string> {
  await ensureClient();
  if (token && Date.now() < expiresAt) return token;
  return requestToken("");
}

export function hasToken(): boolean {
  return !!token && Date.now() < expiresAt;
}

/** Nombre / correo de la cuenta de Google conectada. */
export async function getUserInfo(): Promise<{ email: string; name: string }> {
  const t = await getToken();
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${t}` },
  });
  if (!res.ok) throw new Error("No se pudo obtener la cuenta");
  const j = (await res.json()) as { email?: string; name?: string };
  return { email: j.email ?? "", name: j.name ?? j.email ?? "" };
}

export function signOut(): void {
  const accounts = gapi();
  if (token && accounts) {
    try {
      accounts.oauth2.revoke(token);
    } catch {
      /* noop */
    }
  }
  token = null;
  expiresAt = 0;
}
