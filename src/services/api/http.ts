import { getSession } from "@/context/session-store";
import { ServiceError } from "@/services/contracts/service-error";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5033";

type Metodo = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface Opciones {
  /** Cuerpo en JSON. */
  body?: unknown;
  /** Cuerpo como formulario (para subir archivos). */
  form?: FormData;
  /** Token explícito (por ejemplo, en el primer acceso). Si no, se usa el de la sesión. */
  token?: string;
}

const CODIGOS: Record<number, string> = {
  400: "VALIDATION",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  413: "TOO_LARGE",
};

/** Saca el mensaje de error que envía el backend. */
function mensajeDe(datos: unknown, status: number): string {
  if (datos && typeof datos === "object") {
    const d = datos as { mensaje?: string; errors?: Record<string, string[]> };
    if (d.mensaje) return d.mensaje;
    const primero = d.errors ? Object.values(d.errors)[0]?.[0] : undefined;
    if (primero) return primero;
  }
  if (status === 401) return "Tu sesión expiró. Inicia sesión nuevamente.";
  if (status === 403) return "No tienes permisos para realizar esta operación.";
  if (status === 413) return "El archivo es demasiado grande.";
  return "Ocurrió un error inesperado. Intenta nuevamente.";
}

export async function request<T>(metodo: Metodo, ruta: string, opciones: Opciones = {}): Promise<T> {
  const token = opciones.token ?? getSession()?.token;
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let body: BodyInit | undefined;
  if (opciones.form) {
    // El navegador agrega el Content-Type correcto para los archivos.
    body = opciones.form;
  } else if (opciones.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opciones.body);
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, { method: metodo, headers, body });
  } catch {
    throw new ServiceError("UNAVAILABLE", "No se pudo conectar con el servidor. Intenta nuevamente.");
  }

  // Algunas respuestas (204) no traen contenido.
  const texto = await respuesta.text();
  let datos: unknown = null;
  if (texto) {
    try {
      datos = JSON.parse(texto);
    } catch {
      datos = null;
    }
  }

  if (!respuesta.ok) {
    throw new ServiceError(CODIGOS[respuesta.status] ?? `HTTP_${respuesta.status}`, mensajeDe(datos, respuesta.status));
  }
  return datos as T;
}