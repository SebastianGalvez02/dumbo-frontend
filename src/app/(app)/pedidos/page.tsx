import { MisPedidos } from "./MisPedidos";

// Depende de la sesión del navegador: no se valida como navegación instantánea.
export const instant = false;

export default function PedidosPage() {
  return <MisPedidos />;
}