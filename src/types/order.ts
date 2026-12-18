export type OrderStatus = "Pendiente" | "Pagado" | "Cancelado";
export type PaymentStatus = "Pendiente" | "Aprobado" | "Rechazado";

export interface OrderItem {
  productCode: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  imageUrl: string | null;
}

export interface OrderPayment {
  id: number;
  status: PaymentStatus;
  /** Página de pago de Mercado Pago. Solo existe mientras el pago está pendiente. */
  checkoutUrl: string | null;
}

export interface Order {
  id: number;
  status: OrderStatus;
  total: number;
  currency: string;
  createdAt: string;
  items: OrderItem[];
  payment: OrderPayment | null;
}