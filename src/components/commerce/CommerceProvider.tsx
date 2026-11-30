import { validPhone } from "../../utils/order";
import { useNow } from "../../hooks/useNow";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ShoppingBag,
  Trash2,
  Plus,
  CreditCard,
  Banknote,
  Landmark,
  CalendarDays,
  Check,
  MessageSquare,
  ArrowLeft,
} from "lucide-react";
import { useI18n } from "../../i18n/context";
import { useMoney } from "../../i18n/commerce";
import { useText } from "../../i18n/runtime";
import { ApiError, post, publicPath, request } from "../../services/api";
import { getBootstrap, getMenu, getModifiers } from "../../services/menu.service";
import { watchStatus } from "../../services/live";
import { createOperation, ensureOwner, readOwner } from "../../services/operations";
import { readCart, writeCart } from "../../services/cartStorage";
import {
  totals,
  lineCents,
  modifierValid,
  pickupTerminal,
  wallInput,
  zonedISO,
} from "../../utils/order";
import type {
  Bootstrap,
  CartLine,
  Category,
  Item,
  Modifier,
  PickupOrder,
} from "../../types/public-api";
import { CommerceContext } from "./commerce-context";
import { Modal } from "./Modal";
import { ItemPanel } from "./ItemPanel";
import { OrderPanel } from "./OrderPanel";
import { BookingPanel } from "./BookingPanel";
import { FoodImage, Quantity } from "./DishCard";
import { Consent, ContactFields } from "./CheckoutFields";
import { ConfirmBox } from "./ConfirmBox";
import { closePanel, openPanel, switchPanel, useRoute } from "../../app/navigation";
import { TimeSlots } from "./TimeSlots";
import { addDays, daySlots, hasSchedule } from "../../utils/slots";
import s from "./Commerce.module.css";
function errorText(e: unknown) {
  if (e instanceof Error && e.message === "storage")
    return "Сохранение в браузере недоступно. Разрешите его для оформления.";
  if (e instanceof ApiError) {
    if (e.status === 429) return "Слишком много запросов. Подождите перед повтором.";
    if (e.status === 409) return "Условия изменились. Проверьте заказ и подтвердите снова.";
    if (e.status === 400) return "Проверьте поля и выбранные добавки.";
  }
  return "Не удалось обновить данные. Попробуйте ещё раз.";
}
/** Earliest pickup is this far from now; the backend will provide it (task B3). */
const PICKUP_LEAD_MS = 30 * 60000;
/** Today and tomorrow in the venue zone, with pickup slots during opening hours; null without a schedule. */
function pickupSlotDays(data: Bootstrap, nowMs: number) {
  const zone = data.pickup.timezone;
  const schedule = data.venue.opening_hours;
  if (!hasSchedule(schedule)) return null;
  const today = wallInput(nowMs, zone).slice(0, 10);
  const earliest = wallInput(nowMs + PICKUP_LEAD_MS, zone);
  return [0, 1].map((offset) => {
    const date = addDays(today, offset);
    return { date, slots: daySlots(schedule, date, { step: 15, beforeClose: 15, earliest }) };
  });
}
export function CommerceProvider({ slug, children }: { slug: string; children: ReactNode }) {
  const { locale } = useI18n();
  const tr = useText();
  const now = useNow();
  const money = useMoney();
  const [boot, setBoot] = useState<Bootstrap | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuId, setMenuId] = useState<number | null>(null);
  const [loading, setLoading] = useState(Boolean(slug));
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [menuAttempt, setMenuAttempt] = useState(0);
  const loadedMenu = useRef("");
  const [lines, setLines] = useState<CartLine[]>(() => readCart(slug));
  // Panels are part of the URL (/:slug/cart, /order, /booking): Back closes them, links open them.
  const route = useRoute();
  const panel = slug && route.slug === slug ? route.panel : null;
  const closeAnyPanel = () => closePanel(slug);
  const [dish, setDish] = useState<Item | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [notice, setNotice] = useState("");
  const [comment, setComment] = useState("");
  const [payment, setPayment] = useState("");
  const [time, setTime] = useState("");
  const [pickupDay, setPickupDay] = useState(0);
  const [order, setOrder] = useState<PickupOrder | null>(null);
  const [orderAttempt, setOrderAttempt] = useState(0);
  const [orderError, setOrderError] = useState("");
  const canOrder =
    boot?.mode === "pickup" &&
    boot.pickup.available === true &&
    boot.features.cart_enabled !== false;
  const currency =
    lines[0]?.item.currency || boot?.menus.find((m) => m.id === menuId)?.currency || "KZT";
  const amounts = totals(lines, boot?.pickup.discount_percent || 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const reload = () => {
    setAttempt((n) => n + 1);
    setMenuAttempt((n) => n + 1);
  };
  useEffect(() => {
    if (!slug) return;
    return watchStatus(
      (signal) => getBootstrap(slug, locale, signal),
      (data) => {
        setBoot(data);
        setMenuId((previous) =>
          data.menus.some((m) => m.id === previous)
            ? previous
            : (data.default_menu_id ?? data.menus[0]?.id ?? null),
        );
        setError("");
        setLoading(false);
      },
      () => {
        setError("Не удалось обновить данные. Попробуйте ещё раз.");
        setLoading(false);
      },
      undefined,
      180000,
      () => setMenuAttempt((n) => n + 1),
    );
  }, [slug, locale, attempt]);
  useEffect(() => {
    if (!slug || menuId === null) return;
    const ac = new AbortController();
    // Reset the previous request view before subscribing to the new menu.
    if (loadedMenu.current !== menuId + ":" + locale) {
      setLoading(true);
      setItems([]);
      setCategories([]);
    }
    getMenu(slug, menuId, locale, ac.signal)
      .then((data) => {
        if (ac.signal.aborted) return;
        loadedMenu.current = menuId + ":" + locale;
        setItems(data.items);
        setCategories(data.categories);
        setLoading(false);
        setError("");
        setLines((old) =>
          old.map((l) => {
            const item = data.items.find((i) => i.id === l.item.id);
            return item
              ? { ...l, item: { ...item, price: l.item.price, currency: l.item.currency } }
              : l;
          }),
        );
      })
      .catch((e) => {
        if (!ac.signal.aborted) {
          setError(errorText(e));
          setLoading(false);
        }
      });
    return () => ac.abort();
  }, [slug, menuId, locale, menuAttempt]);
  useEffect(() => {
    if (slug) writeCart(slug, lines);
  }, [slug, lines]);
  useEffect(() => {
    if (!slug) return;
    const key = readOwner(slug, "pickup");
    if (!key) return;
    return watchStatus(
      async (signal) => {
        try {
          return await request<PickupOrder>(publicPath(slug, "pickup/current/"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ owner_key: key }),
            signal,
          });
        } catch (e) {
          if (e instanceof ApiError && e.status === 404) return { missing: true } as const;
          throw e;
        }
      },
      (data) => {
        if ("missing" in data) {
          setOrder(null);
          setOrderError("");
          return;
        }
        setOrder(data);
        setOrderError("");
      },
      () => setOrderError("Обновление недоступно. Показано последнее состояние."),
      (data) => "missing" in data || pickupTerminal(data.status),
    );
  }, [slug, orderAttempt]);
  function add(item: Item, modifiers: (Modifier & { qty: number })[], note: string, qty = 1) {
    if (!canOrder || (lines.length > 0 && lines[0].item.currency !== item.currency)) return false;
    if (!Number.isInteger(qty) || qty < 1) return false;
    const sorted = [...modifiers].sort((a, b) => a.id - b.id);
    const key = JSON.stringify([item.id, sorted.map((m) => [m.id, m.qty]), note]);
    const existing = lines.find((l) => l.key === key);
    if (existing ? existing.qty >= 99 : lines.length >= 100) return false;
    setLines((old) => {
      const found = old.find((l) => l.key === key);
      if (found)
        return old.map((l) => (l.key === key ? { ...l, qty: Math.min(99, l.qty + qty) } : l));
      if (old.length >= 100) return old;
      return [...old, { key, item, qty: Math.min(99, qty), modifiers: sorted, comment: note }];
    });
    setToast({ id: Date.now(), text: tr("Добавлено: {name}").replace("{name}", tr(item.name)) });
    return true;
  }
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);
  function change(key: string, delta: number) {
    setLines((old) =>
      old
        .map((l) => (l.key === key ? { ...l, qty: Math.min(99, l.qty + delta) } : l))
        .filter((l) => l.qty > 0),
    );
  }
  function openCart() {
    setCheckout(false);
    setConfirmClear(false);
    setNotice("");
    openPanel(slug, "cart");
  }
  async function reconcile(): Promise<{ data: Bootstrap; lines: CartLine[]; changed: boolean }> {
    const data = await getBootstrap(slug, locale);
    setBoot(data);
    if (data.mode !== "pickup" || !data.pickup.available) throw new ApiError(409, null);
    const menuIds = [...new Set(lines.map((l) => l.item.menu_id))];
    const pages = await Promise.all(menuIds.map((id) => getMenu(slug, id, locale)));
    const fresh = pages.flatMap((p) => p.items);
    const groups = new Map<number, Awaited<ReturnType<typeof getModifiers>>>();
    for (const id of new Set(
      lines.filter((l) => l.item.has_modifiers || l.modifiers.length).map((l) => l.item.id),
    ))
      groups.set(id, await getModifiers(slug, id, locale));
    let changed = Number(data.pickup.discount_percent) !== Number(boot?.pickup.discount_percent);
    const updated: CartLine[] = [];
    for (const line of lines) {
      const item = fresh.find((i) => i.id === line.item.id);
      if (!item?.is_available) {
        changed = true;
        continue;
      }
      let group = groups.get(item.id);
      if (item.has_modifiers && !group) {
        group = await getModifiers(slug, item.id, locale);
        groups.set(item.id, group);
      }
      const available = group?.modifier_groups.flatMap((g) => g.items) || [];
      const modifiers = line.modifiers
        .map((m) => {
          const f = available.find((a) => a.id === m.id && a.is_available);
          return f ? { ...f, qty: m.qty } : null;
        })
        .filter((m): m is Modifier & { qty: number } => m !== null);
      if (
        modifiers.length !== line.modifiers.length ||
        !modifierValid(
          group?.modifier_groups || [],
          Object.fromEntries(modifiers.map((m) => [m.id, m.qty])),
        )
      ) {
        changed = true;
        continue;
      }
      const next = { ...line, item, modifiers };
      if (lineCents(next) !== lineCents(line) || item.currency !== line.item.currency)
        changed = true;
      updated.push(next);
    }
    setLines(updated);
    return { data, lines: updated, changed };
  }
  async function startCheckout() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      const r = await reconcile();
      if (r.changed) {
        setNotice("Условия изменились. Проверьте заказ и подтвердите снова.");
        return;
      }
      if (!r.lines.length) return;
      setPayment(r.data.pickup.payment_methods[0] || "");
      const days = pickupSlotDays(r.data, Date.now());
      if (days) {
        const firstDay = days.findIndex((d) => d.slots.length > 0);
        setPickupDay(Math.max(0, firstDay));
        setTime(firstDay >= 0 ? days[firstDay].slots[0] : "");
      } else setTime(wallInput(Date.now() + PICKUP_LEAD_MS, r.data.pickup.timezone));
      setCheckout(true);
    } catch (e) {
      setNotice(errorText(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const form = new FormData(event.currentTarget);
    if (!validPhone(String(form.get("phone")))) {
      setNotice("Проверьте номер телефона");
      return;
    }
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      let freshOwner = false;
      const existing = readOwner(slug, "pickup");
      if (existing) {
        try {
          const current = await post<PickupOrder>(publicPath(slug, "pickup/current/"), {
            owner_key: existing,
          });
          if (!pickupTerminal(current.status)) {
            setOrder(current);
            switchPanel(slug, "order");
            setOrderAttempt((n) => n + 1);
            return;
          }
          freshOwner = pickupTerminal(current.status);
        } catch (e) {
          if (!(e instanceof ApiError && e.status === 404)) throw e;
        }
      }
      const r = await reconcile();
      if (r.changed || !r.lines.length) {
        setCheckout(false);
        setNotice("Условия изменились. Проверьте заказ и подтвердите снова.");
        return;
      }
      const pickup_at = zonedISO(time, r.data.pickup.timezone);
      if (Date.parse(pickup_at) <= Date.now()) {
        setNotice("Выберите будущее время");
        return;
      }
      if (!r.data.pickup.payment_methods.includes(payment)) throw new ApiError(409, null);
      const owner = ensureOwner(slug, "pickup", freshOwner);
      const data = await createOperation<PickupOrder>(slug, "pickup", owner, {
        name: String(form.get("name")).trim(),
        phone: String(form.get("phone")).trim(),
        pickup_at,
        payment_method: payment,
        expected_discount_percent: String(r.data.pickup.discount_percent),
        comment,
        items: r.lines.map((l) => ({
          item_id: l.item.id,
          qty: l.qty,
          comment: l.comment,
          modifiers: l.modifiers.map((m) => ({ id: m.id, qty: m.qty })),
        })),
      });
      setOrder(data);
      setLines([]);
      switchPanel(slug, "order");
      setOrderAttempt((n) => n + 1);
      setComment("");
    } catch (e) {
      setNotice(errorText(e));
      if (e instanceof ApiError && e.status === 409) reload();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const slotDays = checkout && boot ? pickupSlotDays(boot, now) : null;
  const value = {
    slug,
    boot,
    items,
    categories,
    menuId,
    selectMenu: setMenuId,
    loading,
    error: tr(error),
    reload,
    lines,
    add,
    change,
    clear: () => setLines([]),
    count,
    subtotal: amounts.subtotal / 100,
    discount: amounts.discount / 100,
    total: amounts.total / 100,
    currency,
    canOrder,
    openCart,
    openDish: setDish,
    openBooking: () => openPanel(slug, "booking"),
    openOrder: () => openPanel(slug, "order"),
    order,
  };
  return (
    <CommerceContext.Provider value={value}>
      {children}
      {count > 0 && canOrder && (
        <button className={s.mobileCart} onClick={openCart}>
          <span>
            <ShoppingBag size={20} />
            {tr("Корзина")}{" "}
            <b key={count} className={s.bump}>
              {count}
            </b>
          </span>
          <strong>
            {amounts.discount > 0 && <s>{money(amounts.subtotal / 100, currency)}</s>}
            {money(amounts.total / 100, currency)}
          </strong>
        </button>
      )}
      <div className={s.toast} role="status" aria-live="polite" data-shown={Boolean(toast)}>
        {toast && (
          <span key={toast.id}>
            <Check size={16} aria-hidden="true" />
            {toast.text}
          </span>
        )}
      </div>
      {dish && <ItemPanel item={dish} close={() => setDish(null)} />}
      {panel === "booking" && boot && <BookingPanel boot={boot} close={() => closeAnyPanel()} />}
      {panel === "order" && (
        <OrderPanel
          order={order}
          error={orderError}
          refresh={() => setOrderAttempt((n) => n + 1)}
          update={setOrder}
          close={() => closeAnyPanel()}
        />
      )}
      {panel === "cart" && (
        <Modal
          title={tr(checkout ? "Самовывоз" : "Корзина")}
          onClose={() => {
            if (!busy) closeAnyPanel();
          }}
        >
          <div className={s.cartContent}>
            <div className={s.cartVenue}>
              <div>
                <span className={s.eyebrow}>{tr("ВАШ ЗАКАЗ ИЗ")}</span>
                <h2>{boot?.venue.name}</h2>
              </div>
              {lines.length > 0 && (
                <button
                  disabled={busy || confirmClear}
                  className={s.iconButton}
                  aria-label={tr("Очистить корзину")}
                  onClick={() => setConfirmClear(true)}
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
            {confirmClear && lines.length > 0 && (
              <ConfirmBox
                title={tr("Очистить корзину?")}
                confirmLabel={tr("Да, очистить")}
                onConfirm={() => {
                  setLines([]);
                  setCheckout(false);
                  setConfirmClear(false);
                }}
                onCancel={() => setConfirmClear(false)}
              />
            )}
            {notice && (
              <p className={s.notice} role="alert">
                {tr(notice)}
              </p>
            )}
            {!canOrder && (
              <p className={s.notice}>{tr("Сейчас заведение не принимает заказы на самовывоз")}</p>
            )}
            {!lines.length ? (
              <div className={s.empty}>
                <ShoppingBag size={40} />
                <h3>{tr("Здесь будет что-то вкусное")}</h3>
                <button className={s.primary} onClick={() => closeAnyPanel()}>
                  {tr("Выбрать блюда")}
                </button>
              </div>
            ) : checkout ? (
              <>
                <button className={s.back} disabled={busy} onClick={() => setCheckout(false)}>
                  <ArrowLeft size={16} />
                  {tr("Назад к корзине")}
                </button>
                <div className={s.pickupBox}>
                  <ShoppingBag />
                  <div>
                    <h3>{boot?.venue.name}</h3>
                    <p>{boot?.venue.address}</p>
                    <p>{tr("Только самовывоз")}</p>
                  </div>
                </div>
                <form id="checkout" className={s.form} onSubmit={submit}>
                  <fieldset disabled={busy}>
                    <ContactFields />
                    {slotDays ? (
                      <div className={s.pickupTime}>
                        <span className={s.pickupTimeLabel}>
                          <CalendarDays size={18} /> {tr("Время выдачи")}
                        </span>
                        <div className={s.dayTabs} role="group" aria-label={tr("Дата")}>
                          {slotDays.map((day, index) => (
                            <button
                              key={day.date}
                              type="button"
                              aria-pressed={index === pickupDay}
                              disabled={!day.slots.length}
                              onClick={() => {
                                setPickupDay(index);
                                if (!time.startsWith(day.date)) setTime(day.slots[0] ?? "");
                              }}
                            >
                              {tr(index === 0 ? "Сегодня" : "Завтра")}
                            </button>
                          ))}
                        </div>
                        {slotDays[pickupDay]?.slots.length ? (
                          <TimeSlots
                            slots={slotDays[pickupDay].slots}
                            value={time}
                            onChange={setTime}
                            asap={pickupDay === 0}
                            label={tr("Выберите время")}
                          />
                        ) : (
                          <p className={s.muted}>{tr("Нет свободного времени")}</p>
                        )}
                        <small>
                          {tr("Время по часовому поясу заведения")}: {boot?.pickup.timezone}
                        </small>
                      </div>
                    ) : (
                      <label>
                        <span className={s.pickupTimeLabel}>
                          <CalendarDays size={18} /> {tr("Время выдачи")}
                        </span>
                        <input
                          required
                          type="datetime-local"
                          value={time}
                          onChange={(e) => setTime(e.target.value)}
                          min={wallInput(now + 60000, boot!.pickup.timezone)}
                        />
                        <small>
                          {tr("Время по часовому поясу заведения")}: {boot?.pickup.timezone}
                        </small>
                      </label>
                    )}
                    <div className={s.paymentGroup} role="group" aria-label={tr("Способ оплаты")}>
                      <strong>{tr("Способ оплаты")}</strong>
                      <div>
                        {boot?.pickup.payment_methods.map((p) => {
                          const bank = p.toLowerCase();
                          const label = bank.includes("kaspi")
                            ? "Kaspi"
                            : bank.includes("halyk")
                              ? "Halyk"
                              : p === "card"
                                ? tr("Картой при получении")
                                : p === "cash"
                                  ? tr("Наличными при получении")
                                  : p;
                          const Icon =
                            p === "cash" ? Banknote : p === "card" ? CreditCard : Landmark;
                          return (
                            <button
                              key={p}
                              type="button"
                              aria-pressed={payment === p}
                              data-bank={
                                bank.includes("kaspi")
                                  ? "kaspi"
                                  : bank.includes("halyk")
                                    ? "halyk"
                                    : p
                              }
                              onClick={() => setPayment(p)}
                            >
                              <span className={s.paymentMark} aria-hidden="true">
                                {bank.includes("kaspi") ? (
                                  "K"
                                ) : bank.includes("halyk") ? (
                                  "H"
                                ) : (
                                  <Icon size={22} />
                                )}
                              </span>
                              <span className={s.paymentName}>{label}</span>
                              <span className={s.paymentCheck} aria-hidden="true">
                                {payment === p && <Check size={12} />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <Consent />
                  </fieldset>
                </form>
              </>
            ) : (
              <>
                <div className={s.cartLines}>
                  {lines.map((l) => (
                    <div className={s.cartLine} key={l.key}>
                      <div className={s.cartImage}>
                        <FoodImage dish={l.item} />
                      </div>
                      <div className={s.lineInfo}>
                        <h3>{tr(l.item.name)}</h3>
                        {l.modifiers.map((m) => (
                          <p key={m.id}>
                            {tr(m.name)} × {m.qty}
                          </p>
                        ))}
                        {l.comment && <p>{l.comment}</p>}
                        <strong>{money(lineCents(l) / 100, l.item.currency)}</strong>
                      </div>
                      <Quantity id={l.key} name={tr(l.item.name)} />
                    </div>
                  ))}
                </div>
                <button className={s.secondary} onClick={() => closeAnyPanel()}>
                  <Plus size={16} />
                  {tr("Добавить ещё блюда")}
                </button>
                <div className={s.extras}>
                  <label className={s.comment}>
                    <span>
                      <MessageSquare size={18} />
                      {tr("Пожелания к заказу")}
                    </span>
                    <textarea
                      maxLength={900}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder={tr("Например, без лука")}
                    />
                  </label>
                </div>
              </>
            )}
          </div>
          {lines.length > 0 && (
            <div className={s.cartFooter}>
              <div className={s.totals}>
                <span>{tr("Блюда")}</span>
                <span>{money(amounts.subtotal / 100, currency)}</span>
                {amounts.discount > 0 && (
                  <>
                    <span className={s.saving}>{tr("Скидка на самовывоз")}</span>
                    <span className={s.saving}>−{money(amounts.discount / 100, currency)}</span>
                  </>
                )}
              </div>
              <div className={s.checkoutRow}>
                <div>
                  <small>{tr("Итого")}</small>
                  <strong>{money(amounts.total / 100, currency)}</strong>
                </div>
                {checkout ? (
                  <button
                    disabled={busy || !canOrder || !time}
                    className={s.primary}
                    type="submit"
                    form="checkout"
                  >
                    {tr(busy ? "Отправляем…" : "Подтвердить заказ")}
                  </button>
                ) : (
                  <button
                    disabled={busy || !canOrder}
                    className={s.primary}
                    onClick={startCheckout}
                  >
                    {tr(busy ? "Проверяем заказ…" : "К оформлению")}
                  </button>
                )}
              </div>
            </div>
          )}
        </Modal>
      )}
    </CommerceContext.Provider>
  );
}
