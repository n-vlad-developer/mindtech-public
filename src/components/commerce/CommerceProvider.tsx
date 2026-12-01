import { Suspense, useEffect, useState, type ReactNode } from "react";
import { closePanel, openPanel, switchPanel, useRoute } from "../../app/navigation";
import { useI18n } from "../../i18n/context";
import { useContent, useT } from "../../i18n/strings";
import type { Item, Modifier } from "../../types/public-api";
import { totals } from "../../utils/order";
import { AddedToast, MobileCartButton } from "./cart/CartFeedback";
import { CommerceContext } from "./commerce-context";
import { useCart } from "./hooks/useCart";
import { useCheckout } from "./hooks/useCheckout";
import { useCurrentOrder } from "./hooks/useCurrentOrder";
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
  const cart = useCart(slug);
  const menu = useVenueMenu(slug, locale, cart.syncItems);
  const current = useCurrentOrder(slug);
  const { boot } = menu;

  // Panels are part of the URL (/:slug/cart, /order, /booking): Back closes them, links open them.
  const route = useRoute();
  const panel = slug && route.slug === slug ? route.panel : null;
  const close = () => closePanel(slug);

  const [dish, setDish] = useState<Item | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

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
      switchPanel(slug, "order");
      current.refresh();
    },
  });

  const canOrder =
    boot?.mode === "pickup" &&
    boot.pickup.available === true &&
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
    setToast({
      id: Date.now(),
      text: tr("Добавлено: {name}", { name: content(item.name) }),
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
    clear: cart.clear,
    count: cart.count,
    ...amounts,
    currency,
    canOrder,
    openCart,
    openDish: setDish,
    openBooking: () => openPanel(slug, "booking"),
    openOrder: () => openPanel(slug, "order"),
    order: current.order,
  };

  return (
    <CommerceContext.Provider value={value}>
      {children}
      {cart.count > 0 && canOrder && (
        <MobileCartButton count={cart.count} {...amounts} currency={currency} onClick={openCart} />
      )}
      <AddedToast toast={toast} />
      <Suspense fallback={null}>
        {dish && <LazyItemPanel item={dish} close={() => setDish(null)} />}
        {panel === "booking" && boot && <LazyBookingPanel boot={boot} close={close} />}
        {panel === "order" && (
          <LazyOrderPanel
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
            onClear={cart.clear}
            close={close}
          />
        )}
      </Suspense>
    </CommerceContext.Provider>
  );
}
