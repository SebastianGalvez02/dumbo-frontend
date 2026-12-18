import type { CategoryInventory, DailySales, ReportFilter, TopProduct } from "@/types/report";

export interface ReportService {
  /** Pedidos pagados agrupados por día. */
  sales(filter: ReportFilter): Promise<DailySales[]>;

  /** Los 10 productos con más unidades vendidas en el período. */
  topProducts(filter: ReportFilter): Promise<TopProduct[]>;

  /** Productos distintos y stock disponible por categoría. */
  inventory(): Promise<CategoryInventory[]>;
}