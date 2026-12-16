import type { Product } from "./product";

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface AddToCartInput {
  productCode: string;
  quantity: number;
}