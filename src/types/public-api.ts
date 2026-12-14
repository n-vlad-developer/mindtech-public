export type Id = number;
/** A plain code on the live backend; an object after backend task B11 (read via paymentOptions). */
export type RawPaymentMethod =
  string | { code: string; label?: string | null; logo?: string | null; online?: boolean };
export interface PickupOptions {
  available: boolean;
  reason: string | null;
  payment_methods: RawPaymentMethod[];
  /**
   * Payment for new orders (checkoutPayments): kaspi_qr and halyk_qr are payment links,
   * remote_kaspi and remote_halyk an invoice the venue issues in the bank app. Without it
   * (older backend) payment_methods is used.
   */
  payment_options?: RawPaymentMethod[];
  discount_percent: number | string;
  timezone: string;
  /** Venue pickup settings (test backend); see pickupSettings for the fallbacks. */
  min_lead_minutes?: number;
  slot_minutes?: number;
  days_ahead?: number;
}
export interface Venue {
  promotion_level?: number;
  is_promoted?: boolean;
  id: Id;
  slug: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  address: string;
  logo: string;
  background: string;
  cover_url?: string | null;
  timezone: string;
  pickup?: PickupOptions;
  reservations_enabled?: boolean;
  review_rating?: { average: number | null; count: number; min_stars: number; max_stars: number };
  welcome_text?: Record<string, string>;
  opening_hours?: { weekday: number; closed: boolean; opens: string; closes: string }[];
}
export interface MenuSummary {
  id: Id;
  name: string;
  currency: string;
  sort_order: number;
}
export interface Bootstrap {
  venue: Venue;
  menus: MenuSummary[];
  default_menu_id: Id | null;
  mode: string;
  features: { reservations_enabled: boolean; cart_enabled: boolean; ordering_enabled: boolean };
  pickup: PickupOptions;
  links: Record<string, string>;
  live_ticket?: string;
}
export interface Category {
  id: Id;
  name: string;
  description: string;
  items_count: number;
}
export interface Item {
  id: Id;
  name: string;
  description: string;
  price: string;
  currency: string;
  weight: number | string | null;
  weight_unit: string;
  image_src: string;
  image_url: string;
  tags: string[];
  allergens: string[];
  is_available: boolean;
  has_modifiers: boolean;
  menu_id: Id;
  category_id: Id;
}
export interface Modifier {
  id: Id;
  name: string;
  price: string;
  currency: string;
  is_available: boolean;
}
export interface ModifierGroup {
  id: Id;
  name: string;
  required: boolean;
  min_select: number;
  max_select: number;
  items: Modifier[];
}
export interface CartLine {
  key: string;
  item: Item;
  qty: number;
  modifiers: (Modifier & { qty: number })[];
  comment: string;
}
export interface PickupOrder {
  order: {
    id: Id;
    status: string;
    total: string;
    subtotal: string;
    pickup_discount_amount: string;
    pickup_discount_percent: string;
    items: {
      id: Id;
      name: string;
      qty: number;
      price: string;
      line_total: string;
      comment: string;
      modifiers: { name: string; qty: number; price: string }[];
    }[];
  };
  currency: string;
  status: string;
  pickup_at: string;
  can_cancel: boolean;
  kitchen_confirmed: boolean;
  payment_method: string;
  /** kaspi_qr, halyk_qr, remote_kaspi, remote_halyk (older orders: card, cash). */
  payment_method_code?: string;
  /** kaspi or halyk for a remote invoice. */
  payment_bank?: string | null;
  /** Remote invoice: the venue has issued it (not that it is paid). */
  payment_ready?: boolean;
  /** Payment link (QR methods); never set for a remote invoice. */
  payment_url: string | null;
  name: string;
  phone: string;
  live_ticket?: string;
}
export interface Reservation {
  id: Id;
  status: string;
  kind: "table" | "vip";
  hall_id: Id;
  hall_name: string;
  table_id: Id | null;
  table_number: number | null;
  starts_at: string;
  ends_at: string | null;
  guests: number;
  name: string;
  phone: string;
  comment: string;
  live_ticket?: string;
}
export interface Availability {
  booking_mode?: "arrival";
  blocking_until_completed?: boolean;
  timezone: string;
  halls: {
    id: Id;
    name: string;
    is_vip: boolean;
    plan_url: string | null;
    vip_available: boolean;
    tables: { id: Id; number: number; capacity: number | null; available: boolean }[];
  }[];
}
