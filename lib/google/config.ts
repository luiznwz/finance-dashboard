// El Client ID es PÚBLICO (es una app de navegador, no hay secreto).
// Se inyecta en build vía NEXT_PUBLIC_GOOGLE_CLIENT_ID.
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

// drive.file = el app sólo accede a los archivos que él mismo crea (privacidad).
// email/profile = para mostrar el nombre / correo de la cuenta conectada.
export const GOOGLE_SCOPE =
  "email profile https://www.googleapis.com/auth/drive.file";

export const SHEET_TITLE = "Dashboard Financiero";

export const googleConfigured = (): boolean => GOOGLE_CLIENT_ID.length > 0;
