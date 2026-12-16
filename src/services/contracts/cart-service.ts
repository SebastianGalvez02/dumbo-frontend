import type { AddToCartInput, CartItem } from "@/types/cart";

export interface CartService {
  list(): Promise<CartItem[]>;
  add(input: AddToCartInput): Promise<void>;
}