import type { OrderService } from "@/services/contracts/order-service";
import { ServiceError } from "@/services/contracts/service-error";
import type { Order, OrderStatus, PaymentStatus } from "@/types/order";
import { request } from "./http";

const RUTA = "/api/pedidos";

interface PedidoDto {
  id: number;
  estado: OrderStatus;
  total: number;
  moneda: string;
  creadoEn: string;
  detalles: { codigo: string; nombre: string; cantidad: number; precioUnitario: number; imagen: string | null }[];
  pago: { id: number; estado: PaymentStatus; checkoutUrl: string | null } | null;
}

function aPedido(d: PedidoDto): Order {
  return {
    id: d.id,
    status: d.estado,
    total: d.total,
    currency: d.moneda,
    createdAt: d.creadoEn,
    items: d.detalles.map((x) => ({
      productCode: x.codigo,
      productName: x.nombre,
      quantity: x.cantidad,
      unitPrice: x.precioUnitario,
      imageUrl: x.imagen,
    })),
    payment: d.pago && { id: d.pago.id, status: d.pago.estado, checkoutUrl: d.pago.checkoutUrl },
  };
}

export const apiOrderService: OrderService = {
  async list() {
    const datos = await request<PedidoDto[]>("GET", RUTA);
    return datos.map(aPedido);
  },

  async create(purchaseKey) {
    const datos = await request<PedidoDto>("POST", RUTA, { body: { claveCompra: purchaseKey } });
    return aPedido(datos);
  },

  async pay(orderId) {
    try {
      return aPedido(await request<PedidoDto>("POST", `${RUTA}/${orderId}/pago`));
    } catch (error) {
      // El backend responde estos casos sin { mensaje }: se traducen aquí.
      if (error instanceof ServiceError && error.code === "HTTP_503") {
        throw new ServiceError("UNAVAILABLE", "El pago con Mercado Pago no está disponible en este momento.");
      }
      if (error instanceof ServiceError && error.code === "HTTP_502") {
        throw new ServiceError("UNAVAILABLE", "No se pudo conectar con Mercado Pago. Intenta nuevamente.");
      }
      throw error;
    }
  },

  async cancel(orderId) {
    await request("POST", `${RUTA}/${orderId}/cancelacion`);
  },
};