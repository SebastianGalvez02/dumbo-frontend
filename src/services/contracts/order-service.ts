import type { Order } from "@/types/order";

export interface OrderService {
  /** Pedidos del cliente, del más reciente al más antiguo. */
  list(): Promise<Order[]>;

  /** Convierte el carrito en un pedido. La clave evita crear dos pedidos si la solicitud se repite. */
  create(purchaseKey: string): Promise<Order>;

  /** Inicia el pago, o revisa en Mercado Pago si un pago pendiente ya se completó. */
  pay(orderId: number): Promise<Order>;

  /** Cancela un pedido pendiente y devuelve los productos al stock. */
  cancel(orderId: number): Promise<void>;
}