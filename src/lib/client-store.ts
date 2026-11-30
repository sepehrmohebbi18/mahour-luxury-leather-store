import type { StoreProduct } from "@/lib/catalog";

export type CartItem = {
  product: StoreProduct;
  colorName: string;
  size: string;
  quantity: number;
};

const CART_KEY = "mahour-cart-v1";
const FAVORITES_KEY = "mahour-favorites-v1";

export function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(CART_KEY);
    return value ? JSON.parse(value) as CartItem[] : [];
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("mahour-cart-updated"));
}

export function readFavorites(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(FAVORITES_KEY);
    return value ? JSON.parse(value) as string[] : [];
  } catch {
    return [];
  }
}

export function writeFavorites(slugs: string[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(slugs));
  window.dispatchEvent(new Event("mahour-favorites-updated"));
}
