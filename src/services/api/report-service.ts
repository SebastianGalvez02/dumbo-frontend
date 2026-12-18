import type { ReportService } from "@/services/contracts/report-service";
import type { ReportFilter } from "@/types/report";
import { request } from "./http";

const RUTA = "/api/reportes";

function rango({ from, to }: ReportFilter) {
  return `?desde=${encodeURIComponent(from)}&hasta=${encodeURIComponent(to)}`;
}

export const apiReportService: ReportService = {
  async sales(filter) {
    const datos = await request<{ fechaUtc: string; moneda: string; pedidos: number; importe: number }[]>(
      "GET",
      `${RUTA}/ventas${rango(filter)}`,
    );
    return datos.map((d) => ({ date: d.fechaUtc, currency: d.moneda, orders: d.pedidos, amount: d.importe }));
  },

  async topProducts(filter) {
    const datos = await request<
      { claveArticulo: string; nombre: string; moneda: string; unidades: number; importe: number }[]
    >("GET", `${RUTA}/productos-mas-vendidos${rango(filter)}`);
    return datos.map((d) => ({
      key: d.claveArticulo,
      name: d.nombre,
      currency: d.moneda,
      units: d.unidades,
      amount: d.importe,
    }));
  },

  async inventory() {
    const datos = await request<{ categoria: string; articulos: number; stockDisponible: number }[]>(
      "GET",
      `${RUTA}/inventario`,
    );
    return datos.map((d) => ({ category: d.categoria, products: d.articulos, stock: d.stockDisponible }));
  },
};