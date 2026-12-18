
import { apiGet, apiPost, solicitar } from "@/lib/api";
import { producto, tokenSesion } from "./api-services";

type ProductoApi = Parameters<typeof producto>[0];

export type Pedido = {
  id: number;
  estado: "Pendiente" | "Pagado" | "Cancelado";
  total: number;
  moneda: string;
  pago: {
    estado: "Pendiente" | "Aprobado" | "Rechazado";
    ordenMercadoPagoId: string | null;
    checkoutUrl: string | null;
  } | null;
};

export async function cargarCarrito() {
  const items = await apiGet<{ producto: ProductoApi; cantidad: number }[]>("/api/carrito", tokenSesion());
  return items.map((item) => ({ producto: producto(item.producto), cantidad: item.cantidad }));
}

export function agregarAlCarrito(codigo: string) {
  return apiPost("/api/carrito", { codigo, cantidad: 1 }, tokenSesion());
}

export function eliminarDelCarrito(codigo: string) {
  return solicitar("DELETE", `/api/carrito?${new URLSearchParams({ codigo })}`, undefined, tokenSesion());
}

export function crearPedido(claveCompra: string) {
  return apiPost<Pedido>("/api/pedidos", { claveCompra }, tokenSesion());
}

export function pagarPedido(id: number) {
  return apiPost<Pedido>(`/api/pedidos/${id}/pago`, undefined, tokenSesion());
}

export function consultarPedido(id: number) {
  return apiGet<Pedido>(`/api/pedidos/${id}`, tokenSesion());
}
