import { Suspense, useState, type ReactNode } from "react";
import { closePanel, openPanel, switchPanel, useRoute } from "../../app/navigation";
import { useSavedVenue } from "../../hooks/useSavedVenue";
import { useI18n } from "../../i18n/context";
import { useContent, useT } from "../../i18n/strings";
import type { Item, Modifier } from "../../types/public-api";
import { lineCents, totals } from "../../utils/order";
import { useMoney } from "../../i18n/money";
import { mediaUrl } from "../../services/api";
import { toast } from "../../services/toast";
import { MobileCartButton } from "./cart/CartFeedback";
import { CommerceContext } from "./commerce-context";
import { useCart } from "./hooks/useCart";
import { useCheckout } from "./hooks/useCheckout";
import { useCurrentOrder } from "./hooks/useCurrentOrder";
import { useCurrentReservation } from "./hooks/useCurrentReservation";
import { useVenueMenu } from "./hooks/useVenueMenu";
import { LazyBookingPanel, LazyCartPanel, LazyItemPanel, LazyOrderPanel } from "./lazyPanels";

/**
 * Everything a venue page needs: menu data, cart, checkout, the current order and the
 * dialogs (dish, cart, order, booking). Mounted per venue (`key={slug}`); empty on the catalog.
 */
export function CommerceProvider({ slug, children }: { slug: string; children: ReactNode }) {
  const { locale } = useI18n();
  const tr = useT();
  const content = useContent();
  const money = useMoney();
  const cart = useCart(slug);
  const menu = useVenueMenu(slug, locale, cart.syncItems);
  const current = useCurrentOrder(slug);
  // An order at another venue stays live too: the header shows it on the catalog and on
  // other venues, and its status notices arrive wherever the guest is.
  const savedOrder = useSavedVenue("order");
  const elsewhere = useCurrentOrder(savedOrder !== slug ? savedOrder : "");
  const booking = useCurrentReservation(slug);
  const { boot } = menu;

  // Panels are part of the URL (/:slug/cart, /order, /booking): Back closes them, links open them.
  const route = useRoute();
  const panel = slug && route.slug === slug ? route.panel : null;
  const close = () => closePanel(slug);

  const [dish, setDish] = useState<Item | null>(null);

  const checkout = useCheckout({
    slug,
    locale,
    boot,
    setBoot: menu.setBoot,
    lines: cart.lines,
    setLines: cart.setLines,
    reload: menu.reload,
    onOrder: (order) => {
      current.setOrder(order);
      toast("Заказ #{id} отправлен", {
        params: { id: order.order.id },
        text: "Заведение подтвердит ваш заказ",
      });
      switchPanel(slug, "order");
      current.refresh();
    },
  });

  const canOrder =
    boot?.mode === "pickup" &&
    boot.pickup.available === true &&
    boot.features.ordering_enabled !== false &&
    boot.features.cart_enabled !== false;
  const currency =
    cart.lines[0]?.item.currency ||
    boot?.menus.find((m) => m.id === menu.menuId)?.currency ||
    "KZT";
  const cents = totals(cart.lines, boot?.pickup.discount_percent || 0);
  const amounts = {
    subtotal: cents.subtotal / 100,
    discount: cents.discount / 100,
    total: cents.total / 100,
  };

  function add(item: Item, modifiers: (Modifier & { qty: number })[], note: string, qty = 1) {
    if (!canOrder || !cart.add(item, modifiers, note, qty)) return false;
    // What went where: the dish (photo, amount, price) into this venue's cart. One notice for
    // the cart: the next dish replaces it instead of stacking up.
    const price = lineCents({ key: "", item, modifiers, qty, comment: note }) / 100;
    toast("Добавлено в корзину «{venue}»", {
      text: "{name} × {qty} · {price}",
      params: {
        venue: boot?.venue.name || "",
        name: content(item.name),
        qty,
        price: money(price, item.currency),
      },
      image: mediaUrl(item.image_src || item.image_url) || undefined,
      action: { label: "Корзина", run: openCart },
      key: "cart",
      duration: 4000,
    });
    return true;
  }

  function openCart() {
    checkout.setOpen(false);
    checkout.setNotice("");
    openPanel(slug, "cart");
  }

  const value = {
    slug,
    boot,
    items: menu.items,
    categories: menu.categories,
    menuId: menu.menuId,
    selectMenu: menu.setMenuId,
    loading: menu.loading,
    error: menu.error ? tr(menu.error) : "",
    notFound: menu.notFound,
    reload: menu.reload,
    lines: cart.lines,
    add,
    change: cart.change,
    clear: () => {
      cart.clear();
      toast.neutral("Корзина очищена", { key: "cart" });
    },
    count: cart.count,
    ...amounts,
    currency,
    canOrder,
    openCart,
    openDish: setDish,
    openBooking: () => openPanel(slug, "booking"),
    openOrder: () => openPanel(slug, "order"),
    order: current.order,
    elsewhere,
    reservation: booking.reservation,
  };

  return (
    <CommerceContext.Provider value={value}>
      {children}
      {cart.count > 0 && canOrder && (
        <MobileCartButton count={cart.count} {...amounts} currency={currency} onClick={openCart} />
      )}
      <Suspense fallback={null}>
        {dish && <LazyItemPanel item={dish} close={() => setDish(null)} />}
        {panel === "booking" && boot && (
          <LazyBookingPanel boot={boot} booking={booking} close={close} />
        )}
        {panel === "order" && (
          <LazyOrderPanel
            slug={slug}
            venue={{
              name: boot?.venue.name || "",
              timezone: boot?.pickup.timezone || "Asia/Almaty",
              address: boot?.venue.address,
            }}
            order={current.order}
            error={current.error}
            refresh={current.refresh}
            update={current.setOrder}
            close={close}
          />
        )}
        {panel === "cart" && (
          <LazyCartPanel
            boot={boot}
            lines={cart.lines}
            amounts={amounts}
            currency={currency}
            canOrder={canOrder}
            checkout={checkout}
            onClear={value.clear}
            close={close}
          />
        )}
      </Suspense>
    </CommerceContext.Provider>
  );
}
