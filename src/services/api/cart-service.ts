import type { CartService } from "@/services/contracts/cart-service";
import { request } from "./http";
import { aProducto, type MensajeDto, type ProductoDto } from "./mappers";

interface ItemCarritoDto {
  producto: ProductoDto;
  cantidad: number;
}

export const apiCartService: CartService = {
  async list() {
    const datos = await request<ItemCarritoDto[]>("GET", "/api/carrito");
    return datos.map((d) => ({ product: aProducto(d.producto), quantity: d.cantidad }));
  },

  async add(input) {
    await request<MensajeDto>("POST", "/api/carrito", {
      body: { codigo: input.productCode, cantidad: input.quantity },
    });
  },

  async remove(productCode, quantity) {
    await request<null>(
      "DELETE",
      `/api/carrito?codigo=${encodeURIComponent(productCode)}&cantidad=${quantity}`,
    );
  },
};