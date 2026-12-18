/** Rango de fechas en formato yyyy-MM-dd (UTC). Ambas fechas se incluyen. */
export interface ReportFilter {
  from: string;
  to: string;
}

export interface DailySales {
  date: string;
  currency: string;
  orders: number;
  amount: number;
}

export interface TopProduct {
  key: string;
  name: string;
  currency: string;
  units: number;
  amount: number;
}

export interface CategoryInventory {
  category: string;
  products: number;
  stock: number;
}