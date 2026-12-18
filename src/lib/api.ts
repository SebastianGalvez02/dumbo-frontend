
const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(public readonly status: number, mensaje: string) {
    super(mensaje);
    this.name = "ApiError";
  }
}

function extraerMensaje(datos: unknown, status: number): string {
  if (datos && typeof datos === "object") {
    const respuesta = datos as { mensaje?: string; title?: string; errors?: Record<string, string[]> };
    const mensaje = respuesta.mensaje ?? Object.values(respuesta.errors ?? {})[0]?.[0] ?? respuesta.title;
    if (mensaje) return mensaje;
  }
  if (status === 401) return "Inicia sesión nuevamente.";
  if (status === 403) return "No tienes permisos para realizar esta acción.";
  return "La API de Dumbo no pudo completar la solicitud.";
}

export async function solicitar<T>(
  metodo: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  ruta: string,
  body?: unknown,
  token?: string,
): Promise<T> {
  const formulario = body instanceof FormData;
  const respuesta = await fetch(`${apiUrl}${ruta}`, {
    method: metodo,
    cache: "no-store",
    headers: {
      ...(body !== undefined && !formulario ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formulario ? body : body === undefined ? undefined : JSON.stringify(body),
  });

  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) throw new ApiError(respuesta.status, extraerMensaje(datos, respuesta.status));
  return datos as T;
}

export const apiGet = <T>(ruta: string, token?: string) => solicitar<T>("GET", ruta, undefined, token);
export const apiPost = <T>(ruta: string, body: unknown, token?: string) => solicitar<T>("POST", ruta, body, token);
export const apiPut = <T>(ruta: string, body: unknown, token?: string) => solicitar<T>("PUT", ruta, body, token);
export const apiPatch = <T>(ruta: string, body: unknown, token?: string) => solicitar<T>("PATCH", ruta, body, token);

export function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "No se pudo conectar con el servidor. Intenta nuevamente.";
}
