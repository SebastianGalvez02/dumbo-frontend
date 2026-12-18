import { EstadoVacio } from "@/components/EstadoVacio";

import { dataSource } from "@/services";
import { CarritoApi } from "./CarritoApi";

export const instant = false;

export default function CarritoPage() {
  if (dataSource === "api") return <CarritoApi />;

  return (
    <EstadoVacio
      icono="cart"
      titulo="Tu carrito está vacío"
      descripcion="Aquí verás los productos que agregues desde el catálogo."
    />
  );
}
