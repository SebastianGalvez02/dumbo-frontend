import { getSession, saveSession } from "@/context/session-store";
import type { Session } from "@/types/session";

const CLAVE_SESION = "dumbo:sesion-pago";
const CLAVE_REVISION = "dumbo:revisar-pago";

// Se llama justo antes de ir a pagar.
export function guardarSesionParaPago() {
  const session = getSession();
  if (!session) return;
  sessionStorage.setItem(CLAVE_SESION, JSON.stringify(session));
  sessionStorage.setItem(CLAVE_REVISION, "1");
}

// Al volver de Mercado Pago recupera la sesión guardada. Devuelve true si lo logró.
export function recuperarSesionDePago(): boolean {
  if (getSession()) return true;
  const guardada = sessionStorage.getItem(CLAVE_SESION);
  sessionStorage.removeItem(CLAVE_SESION);
  if (!guardada) return false;
  try {
    saveSession(JSON.parse(guardada) as Session);
    return true;
  } catch {
    // Token vencido o datos inválidos: se irá al login.
    sessionStorage.removeItem(CLAVE_REVISION);
    return false;
  }
}

export function hayPagoPorRevisar() {
  return sessionStorage.getItem(CLAVE_REVISION) !== null;
}

export function terminarRevisionDePago() {
  sessionStorage.removeItem(CLAVE_REVISION);
  sessionStorage.removeItem(CLAVE_SESION);
}