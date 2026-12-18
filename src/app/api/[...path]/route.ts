
import type { NextRequest } from "next/server";

const maxBody = 6 * 1024 * 1024;

async function forward(request: NextRequest): Promise<Response> {
  const path = request.nextUrl.pathname;
  if (!/^\/api\/(auth|productos|clientes|trabajadores|carrito|pedidos)(\/|$)/.test(path)) {
    return Response.json({ mensaje: "Ruta no disponible." }, { status: 404 });
  }

  const destination = new URL(process.env.BACKEND_URL ?? "http://127.0.0.1:5033");
  destination.pathname = path;
  destination.search = request.nextUrl.search;

  const headers = new Headers();
  for (const name of ["authorization", "content-type", "accept"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const hasBody = request.method !== "GET";
  if (hasBody && Number(request.headers.get("content-length")) > maxBody) {
    return Response.json({ mensaje: "El archivo supera el tamaño permitido." }, { status: 413 });
  }

  const body = hasBody ? await request.arrayBuffer() : undefined;
  if (body && body.byteLength > maxBody) {
    return Response.json({ mensaje: "El archivo supera el tamaño permitido." }, { status: 413 });
  }

  try {
    const upstream = await fetch(destination, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]),
    });

    const responseHeaders = new Headers({ "Cache-Control": "no-store" });
    const contentType = upstream.headers.get("content-type");
    if (contentType) responseHeaders.set("Content-Type", contentType);
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch (error) {
    console.error("Falló la conexión con Dumbo API", error);
    return Response.json({ mensaje: "No se pudo conectar con el backend de Dumbo." }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
