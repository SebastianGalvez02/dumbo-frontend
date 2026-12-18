import { services } from "@/services";
import type { Order } from "@/types/order";

// Cancela el pedido (libera el stock) y devuelve sus productos al carrito.
export async function devolverAlCarrito(pedido: Order) {
  await services.orders.cancel(pedido.id);
  for (const item of pedido.items) {
    try {
      await services.cart.add({ productCode: item.productCode, quantity: item.quantity });
    } catch {
      // Si un producto ya no tiene stock, se omite y se siguen agregando los demás.
    }
  }
}

// Revisa con Mercado Pago los pedidos que quedaron esperando pago.
// Si el pago fue rechazado o nunca se generó, los productos vuelven al carrito.
export async function conciliarPedidos() {
  const pedidos = await services.orders.list();
  for (const pedido of pedidos) {
    if (pedido.status !== "Pendiente") continue;
    try {
      const actualizado =
        pedido.payment?.status === "Pendiente" ? await services.orders.pay(pedido.id) : pedido;
      if (actualizado.status === "Pendiente" && actualizado.payment?.status !== "Pendiente") {
        await devolverAlCarrito(actualizado);
      }
    } catch {
      // Si falla, se vuelve a intentar la próxima vez.
    }
  }
}