import { createContext, useContext } from "react";
import type {
  Bootstrap,
  CartLine,
  Category,
  Item,
  Modifier,
  PickupOrder,
  Reservation,
} from "../../types/public-api";
export interface CommerceState {
  slug: string;
  boot: Bootstrap | null;
  items: Item[];
  categories: Category[];
  menuId: number | null;
  selectMenu: (id: number) => void;
  loading: boolean;
  error: string;
  /** No venue with this address. */
  notFound: boolean;
  reload: () => void;
  lines: CartLine[];
  add: (item: Item, mods: (Modifier & { qty: number })[], comment: string, qty?: number) => boolean;
  change: (key: string, delta: number) => void;
  clear: () => void;
  count: number;
  subtotal: number;
  discount: number;
  total: number;
  currency: string;
  canOrder: boolean;
  openCart: () => void;
  openDish: (item: Item) => void;
  openBooking: () => void;
  openOrder: () => void;
  order: PickupOrder | null;
  /** The guest's reservation here (any status), live while the venue page is open. */
  reservation: Reservation | null;
}
export const CommerceContext = createContext<CommerceState | null>(null);
export function useCommerce() {
  const c = useContext(CommerceContext);
  if (!c) throw new Error("CommerceProvider required");
  return c;
}
