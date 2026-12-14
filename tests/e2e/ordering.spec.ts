import { addTea, expect, fillContacts, openVenue, test } from "./test";
import type { Page } from "@playwright/test";
import pickupCurrent from "../fixtures/pickup-current.json" with { type: "json" };

/** Catalog with pickup on or off at every venue (the fixture has it off). */
async function catalogPickup(page: Page, available: boolean) {
  await page.route("**/api/guest/public/?*", async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    for (const venue of data.venues) venue.pickup = { ...venue.pickup, available };
    await route.fulfill({ response, json: data });
  });
}

test.describe("Меню и корзина", () => {
  test("меню: вкладки, категории, обязательные добавки", async ({ page }) => {
    await openVenue(page);
    await expect(page.getByRole("button", { name: "Основное" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByRole("button", { name: "Напитки" })).toBeVisible();

    await page.getByRole("button", { name: "Добавить Чай" }).first().click();
    const dialog = page.locator("dialog[open]");
    const addToCart = dialog.getByRole("button", { name: /В корзину/ });
    // The "Добавки" group is required: nothing can be added without a lemon.
    await expect(addToCart).toBeDisabled();
    await dialog.getByRole("button", { name: "Добавить Лимон" }).click();
    await expect(addToCart).toBeEnabled();
    await expect(addToCart).toContainText("225");
    await dialog
      .getByRole("group", { name: "Количество" })
      .getByRole("button", { name: "Добавить Чай" })
      .click();
    await expect(addToCart).toContainText("450");
    await addToCart.click();

    const added = page.locator("[popover]");
    await expect(added.getByText("Добавлено в корзину «Demo Kitchen»")).toBeVisible();
    await expect(added.getByText(/^Чай × 2 · 450/)).toBeVisible();
    await expect(page.locator("main article").first()).toContainText("В корзине: 2");
    await expect(page.getByRole("button", { name: /^Корзина: 2, 405/ })).toBeVisible();
  });

  test("корзина: суммы со скидкой, количество, очистка с подтверждением", async ({ page }) => {
    await openVenue(page);
    await addTea(page, 2);
    await page.getByRole("button", { name: /^Корзина:/ }).click();
    await expect(page).toHaveURL(/\/q1-demo\/cart$/);
    const dialog = page.locator("dialog[open]");
    await expect(dialog.getByText("Лимон × 1")).toBeVisible();
    await expect(dialog.getByText("Скидка на самовывоз")).toBeVisible();
    await expect(dialog.getByText("−45")).toBeVisible();
    await expect(dialog.locator("strong", { hasText: "405" }).last()).toBeVisible();

    await dialog.getByRole("button", { name: "Очистить корзину" }).click();
    await expect(dialog.getByText("Очистить корзину?")).toBeVisible();
    await dialog.getByRole("button", { name: "Назад" }).click();
    await expect(dialog.getByText("Чай").first()).toBeVisible();

    await dialog.getByRole("button", { name: "Очистить корзину" }).click();
    await dialog.getByRole("button", { name: "Да, очистить" }).click();
    await expect(dialog.getByText("Здесь будет что-то вкусное")).toBeVisible();

    // Back closes the panel opened from the venue page.
    await page.goBack();
    await expect(page).toHaveURL(/\/q1-demo\/$/);
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });

  test("корзина сохраняется после перезагрузки", async ({ page }) => {
    await catalogPickup(page, true);
    await openVenue(page);
    await addTea(page);
    await page.reload();
    await expect(page.getByRole("button", { name: /^Корзина: 1,/ })).toBeVisible();
    await page.goto("/");
    await expect(page.getByRole("link", { name: /Ваша корзина в «Demo Kitchen»/ })).toBeVisible();
  });
});

test.describe("Самовывоз", () => {
  test("оформление, статус заказа, без дубля, отмена", async ({ page }) => {
    await openVenue(page);
    await addTea(page);
    await page.getByRole("button", { name: /^Корзина:/ }).click();
    const dialog = page.locator("dialog[open]");
    await dialog.getByRole("button", { name: "К оформлению" }).click();

    // Slots: the first available one is preselected, only within opening hours.
    const slots = dialog.getByRole("group", { name: "Выберите время" });
    await expect(slots.locator('[aria-pressed="true"]')).toHaveCount(1);
    await expect(dialog.getByRole("button", { name: /Картой при получении/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await fillContacts(page);
    await dialog.getByRole("button", { name: "Подтвердить заказ" }).click();

    await expect(page).toHaveURL(/\/q1-demo\/order$/);
    await expect(dialog.getByRole("heading", { name: "Заказ отправлен" })).toBeVisible();
    const orderId = (await dialog.getByText(/#\d+ · Demo Kitchen/).textContent())!.match(
      /#(\d+)/,
    )![1];
    await expect(page.getByRole("button", { name: /^Корзина:/ })).toHaveCount(0);

    // A second checkout while the order is open shows that order instead of creating a new one.
    await page.goBack();
    await addTea(page);
    await page.getByRole("button", { name: /^Корзина:/ }).click();
    await dialog.getByRole("button", { name: "К оформлению" }).click();
    await fillContacts(page);
    await dialog.getByRole("button", { name: "Подтвердить заказ" }).click();
    await expect(dialog.getByText(`#${orderId} · Demo Kitchen`)).toBeVisible();

    // The order survives a reload (restored by the owner key).
    await page.reload();
    await expect(page.getByRole("dialog").getByText(`#${orderId} · Demo Kitchen`)).toBeVisible();

    await dialog.getByRole("button", { name: "Отменить заказ" }).click();
    await expect(dialog.getByText(`Отменить заказ #${orderId}?`)).toBeVisible();
    await dialog.getByRole("button", { name: "Да, отменить" }).click();
    await expect(dialog.getByRole("heading", { name: "Отменён" })).toBeVisible();
    await expect(page.locator("[popover]").getByText(`Заказ #${orderId} отменён`)).toBeVisible();
  });

  test("корзина заведения видна в шапке каталога, пока она не пуста", async ({ page }) => {
    await catalogPickup(page, true);
    await openVenue(page);
    await addTea(page);
    await page.goto("/");
    const kept = page
      .locator("header")
      .getByRole("button", { name: /^Ваша корзина в «Demo Kitchen»: 1,/ });
    await expect(kept).toBeVisible();
    await kept.click();
    await expect(page).toHaveURL(/\/q1-demo\/cart$/);
    const dialog = page.locator("dialog[open]");
    await expect(dialog.getByText("Чай").first()).toBeVisible();

    // Emptied: nothing to offer in the catalog.
    await dialog.getByRole("button", { name: "Очистить корзину" }).click();
    await dialog.getByRole("button", { name: "Да, очистить" }).click();
    await page.goto("/");
    await expect(page.locator("header").getByRole("button", { name: /^Ваша корзина/ })).toHaveCount(
      0,
    );
  });

  test("принятый заказ нельзя отменить меньше чем за 24 часа до выдачи", async ({ page }) => {
    const order = (hoursAhead: number) => ({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ...pickupCurrent,
        status: "accepted",
        // The backend applies the 24-hour rule in can_cancel.
        can_cancel: hoursAhead > 24,
        pickup_at: new Date(Date.now() + hoursAhead * 3600000).toISOString(),
      }),
    });
    let hours = 3;
    await page.route("**/api/guest/public/q1-demo/pickup/current/", (route) =>
      route.fulfill(order(hours)),
    );
    await page.addInitScript(() =>
      localStorage.setItem("mindtech.pickup.v1:http://127.0.0.1:18300:q1-demo", "a".repeat(64)),
    );
    await page.goto("/q1-demo/order");
    const dialog = page.locator("dialog[open]");
    await expect(dialog.getByRole("heading", { name: "Принят в работу" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Отменить заказ" })).toHaveCount(0);
    await expect(dialog.getByText(/не позже чем за 24 часа/)).toBeVisible();

    hours = 30;
    await page.reload();
    await expect(
      page.locator("dialog[open]").getByRole("button", { name: "Отменить заказ" }),
    ).toBeVisible();
  });

  test("заказ виден в шапке каталога и открывается там же", async ({ page }) => {
    await page.route("**/api/guest/public/q1-demo/pickup/current/", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ...pickupCurrent,
          status: "accepted",
          pickup_at: new Date(Date.now() + 30 * 3600000).toISOString(),
        }),
      }),
    );
    await page.addInitScript(() =>
      localStorage.setItem("mindtech.pickup.v1:http://127.0.0.1:18300:q1-demo", "a".repeat(64)),
    );
    // Seen once at the venue, the order follows the guest to the catalog.
    await openVenue(page);
    const button = page
      .locator("header")
      .getByRole("button", { name: "Заказ #1 · Demo Kitchen · Принят в работу" });
    await expect(button).toBeVisible();
    await page.goto("/");
    await expect(button).toBeVisible();

    // It opens over the catalog: the address stays, the venue is one click away.
    await button.click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog.getByRole("heading", { name: "Принят в работу" })).toBeVisible();
    await expect(dialog.getByText("#1 · Demo Kitchen")).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await dialog.getByRole("button", { name: "Открыть меню «Demo Kitchen»" }).click();
    await expect(page).toHaveURL(/\/q1-demo\/$/);
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });

  test("оплата: QR-ссылки и счёт в приложение банка, без наличных и карты", async ({ page }) => {
    // The current backend: payment_options (card and cash are still in payment_methods).
    await page.route(/\/api\/guest\/public\/q1-demo\/\?/, async (route) => {
      const response = await route.fetch();
      const data = await response.json();
      data.pickup.payment_options = [
        { code: "kaspi_qr", label: "Kaspi QR" },
        { code: "halyk_qr", label: "Halyk QR" },
        { code: "remote_kaspi" },
        { code: "remote_halyk" },
        { code: "cash", label: "Наличными" },
      ];
      await route.fulfill({ response, json: data });
    });
    await openVenue(page);
    await addTea(page);
    await page.getByRole("button", { name: /^Корзина:/ }).click();
    const dialog = page.locator("dialog[open]");
    await dialog.getByRole("button", { name: "К оформлению" }).click();

    const payments = dialog.getByRole("group", { name: "Способ оплаты" });
    // Kaspi's payment link goes by its product name, whatever the backend label says.
    await expect(payments.getByRole("button", { name: "Kaspi Рестораны" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(payments.getByRole("button", { name: "Halyk QR" })).toBeVisible();
    await expect(payments.getByRole("button", { name: /Наличными|Картой/ })).toHaveCount(0);

    // Two invoice banks are one choice, then the bank.
    await payments.getByRole("button", { name: /Счёт в приложение банка/ }).click();
    const banks = dialog.getByRole("group", { name: "Банк для счёта" });
    await expect(banks.getByRole("button", { name: "Kaspi" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await banks.getByRole("button", { name: "Halyk" }).click();
    await expect(dialog.getByText(/счёт в приложение Halyk на ваш номер/)).toBeVisible();

    await fillContacts(page);
    const sent = page.waitForRequest(
      (r) => r.method() === "POST" && /\/pickup\/$/.test(new URL(r.url()).pathname),
    );
    await dialog.getByRole("button", { name: "Подтвердить заказ" }).click();
    const body = (await sent).postDataJSON();
    expect(body.payment_method).toBe("remote");
    expect(body.payment_bank).toBe("halyk");

    // The order: the venue issues the invoice by hand; no payment link.
    const payment = dialog.getByRole("region", { name: "Оплата" });
    await expect(payment.getByText("Счёт в Halyk")).toBeVisible();
    await expect(payment.getByText("Ждём счёт")).toBeVisible();
    await expect(
      payment.getByText(/на номер \+7 \(\d{3}\) \d{3} \d{2}-\d{2} на сумму 202,5/),
    ).toBeVisible();
    await expect(dialog.getByRole("link", { name: /Перейти к оплате/ })).toHaveCount(0);
  });

  test("оплата: счёт выставлен (payment_ready) — без ссылки, с подсказкой", async ({ page }) => {
    await page.route("**/api/guest/public/q1-demo/pickup/current/", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ...pickupCurrent,
          status: "accepted",
          payment_method: "remote",
          payment_method_code: "remote_kaspi",
          payment_bank: "kaspi",
          payment_ready: true,
          payment_url: null,
        }),
      }),
    );
    await page.addInitScript(() =>
      localStorage.setItem("mindtech.pickup.v1:http://127.0.0.1:18300:q1-demo", "a".repeat(64)),
    );
    await page.goto("/q1-demo/order");
    const payment = page.locator("dialog[open]").getByRole("region", { name: "Оплата" });
    await expect(payment.getByText("Счёт выставлен в Kaspi")).toBeVisible();
    await expect(payment.getByText("Счёт выставлен", { exact: true })).toBeVisible();
    await expect(
      payment.getByText(/Откройте приложение Kaspi и оплатите счёт на 630/),
    ).toBeVisible();
  });

  test("отказ в отмене: причина от сервера в уведомлении", async ({ page }) => {
    await page.route("**/api/guest/public/q1-demo/pickup/current/", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ...pickupCurrent, status: "accepted", can_cancel: true }),
      }),
    );
    await page.route("**/api/guest/public/q1-demo/pickup/cancel/", (route) =>
      route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Заказ уже готовится" }),
      }),
    );
    await page.addInitScript(() =>
      localStorage.setItem("mindtech.pickup.v1:http://127.0.0.1:18300:q1-demo", "a".repeat(64)),
    );
    await page.goto("/q1-demo/order");
    const dialog = page.locator("dialog[open]");
    await dialog.getByRole("button", { name: "Отменить заказ" }).click();
    await dialog.getByRole("button", { name: "Да, отменить" }).click();
    const notices = page.locator("[popover]");
    await expect(notices.getByText("Не удалось отменить заказ")).toBeVisible();
    await expect(notices.getByText("Заказ уже готовится")).toBeVisible();
  });

  test("шапка: язык справа; бронь и корзина только когда заведение их принимает", async ({
    page,
  }) => {
    const header = page.locator("header");
    const language = header.getByRole("button", { name: /^Выбрать язык/ });
    // Language is the last button, with booking and cart on.
    await openVenue(page);
    await addTea(page);
    await expect(header.getByRole("button", { name: "Бронь стола" })).toBeVisible();
    await expect(header.locator("button").last()).toHaveAttribute("aria-label", /^Выбрать язык/);
    await expect(language).toBeVisible();

    // No shift: the backend turns booking and ordering off; the buttons go.
    await page.route(/\/api\/guest\/public\/q1-demo\/\?/, async (route) => {
      const response = await route.fetch();
      const data = await response.json();
      data.mode = "view_only";
      data.pickup.available = false;
      data.pickup.reason = "no_admin";
      data.features.reservations_enabled = false;
      data.features.ordering_enabled = false;
      await route.fulfill({ response, json: data });
    });
    await page.reload();
    await expect(page.getByText("Меню доступно для просмотра")).toBeVisible();
    await expect(page.getByRole("button", { name: "Бронь стола" })).toHaveCount(0);
    await expect(header.getByRole("button", { name: /^Корзина:/ })).toHaveCount(0);

    // The catalog keeps the cart out of sight while that venue does not take orders.
    await catalogPickup(page, false);
    await page.goto("/");
    await expect(page.locator("#catalog-title")).toBeVisible();
    await expect(header.getByRole("button", { name: /^Ваша корзина/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Ваша корзина в/ })).toHaveCount(0);
  });

  test("409 при создании заказа: понятное сообщение", async ({ page }) => {
    await page.route("**/api/guest/public/q1-demo/pickup/", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 409, contentType: "application/json", body: "{}" })
        : route.fallback(),
    );
    await openVenue(page);
    await addTea(page);
    await page.getByRole("button", { name: /^Корзина:/ }).click();
    const dialog = page.locator("dialog[open]");
    await dialog.getByRole("button", { name: "К оформлению" }).click();
    await fillContacts(page);
    await dialog.getByRole("button", { name: "Подтвердить заказ" }).click();
    await expect(dialog.getByRole("alert").filter({ hasText: "Условия изменились" })).toBeVisible();
  });

  test("неверный телефон", async ({ page }) => {
    await openVenue(page);
    await addTea(page);
    await page.getByRole("button", { name: /^Корзина:/ }).click();
    const dialog = page.locator("dialog[open]");
    await dialog.getByRole("button", { name: "К оформлению" }).click();
    await dialog.getByLabel("Ваше имя").fill("Тест");
    await dialog.getByRole("textbox", { name: "Телефон" }).fill("777");
    await dialog.getByRole("checkbox").check();
    await dialog.getByRole("button", { name: "Подтвердить заказ" }).click();
    // The browser blocks the form (pattern); the order is not sent.
    await expect(page).toHaveURL(/\/q1-demo\/cart$/);
    await expect(dialog.getByRole("heading", { name: "Заказ отправлен" })).toHaveCount(0);
  });

  test("время выдачи: час, затем минуты; «как можно скорее» не устаревает", async ({ page }) => {
    // Wednesday 12:05 in Karaganda: the soonest pickup is 12:45 (30 minutes to prepare).
    await page.clock.install({ time: new Date("2026-12-02T12:05:00+05:00") });
    await openVenue(page);
    await addTea(page);
    await page.getByRole("button", { name: /^Корзина:/ }).click();
    const dialog = page.locator("dialog[open]");
    await dialog.getByRole("button", { name: "К оформлению" }).click();

    const asap = dialog.getByRole("button", { name: /Как можно скорее/ });
    await expect(asap).toHaveAttribute("aria-pressed", "true");
    await expect(asap).toContainText("12:45");

    const hours = dialog.getByRole("group", { name: "Час" });
    const times = dialog.getByRole("group", { name: "Выберите время" });
    await expect(times.getByRole("button")).toHaveText(["12:45"]);
    await hours.getByRole("button", { name: "18:00" }).click();
    await expect(times.getByRole("button")).toHaveText(["18:00", "18:15", "18:30", "18:45"]);
    await times.getByRole("button", { name: "18:30" }).click();
    await hours.getByRole("button", { name: "19:00" }).click();
    // The minutes are kept when the new hour has them.
    await expect(times.locator('[aria-pressed="true"]')).toHaveText("19:30");
    await expect(asap).toHaveAttribute("aria-pressed", "false");

    // "As soon as possible" follows the clock while the form stays open.
    await asap.click();
    await page.clock.fastForward("15:00");
    await expect(asap).toContainText("13:00");
    await expect(asap).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("Бронь стола", () => {
  test("поиск стола, бронь, отмена", async ({ page }) => {
    await openVenue(page);
    await page.locator("main").getByRole("button", { name: "Бронь стола" }).click();
    await expect(page).toHaveURL(/\/q1-demo\/booking$/);
    const dialog = page.locator("dialog[open]");
    await expect(
      dialog.getByRole("group", { name: "Выберите время" }).locator('[aria-pressed="true"]'),
    ).toHaveCount(1);

    // Picking an hour selects a time within it; the times shown are only that hour's.
    await dialog.getByRole("button", { name: /^вс/i }).click();
    const hour = dialog.getByRole("group", { name: "Час" }).getByRole("button").last();
    const hh = (await hour.textContent())!.trim();
    await hour.click();
    const times = dialog.getByRole("group", { name: "Выберите время" }).getByRole("button");
    await expect(times.and(page.locator('[aria-pressed="true"]'))).toHaveText(
      new RegExp(`^${hh}:`),
    );
    for (const time of await times.allTextContents()) expect(time).toMatch(new RegExp(`^${hh}:`));

    await dialog.getByRole("button", { name: "Найти свободный стол" }).click();
    await expect(dialog.getByRole("button", { name: "Весь VIP-зал" })).toBeVisible();
    await dialog.getByRole("button", { name: /Стол 1/ }).click();
    await expect(dialog.getByRole("heading", { name: "Детали бронирования" })).toBeVisible();

    await fillContacts(page);
    await dialog.getByRole("button", { name: "Подтвердить бронь" }).click();
    await expect(dialog.getByRole("heading", { name: "Ожидает подтверждения" })).toBeVisible();
    await expect(dialog.getByText(/Моя бронь #\d+/)).toBeVisible();
    // A notice, and the header now leads to the reservation.
    const notices = page.locator("[popover]");
    await expect(notices.getByText("Бронь отправлена")).toBeVisible();
    await expect(page.locator("header").getByRole("button", { name: "Моя бронь" })).toBeVisible();

    await dialog.getByRole("button", { name: "Отменить бронь" }).click();
    await dialog.getByRole("button", { name: "Да, отменить" }).click();
    await expect(dialog.getByRole("heading", { name: "Бронь отменена" })).toBeVisible();
    await expect(notices.getByText("Бронь отменена")).toBeVisible();
    await expect(page.locator("header").getByRole("button", { name: "Бронь стола" })).toBeVisible();
  });

  test("время брони не устаревает, пока окно открыто", async ({ page }) => {
    // Wednesday 12:05: the first arrival is 13:15 (bookings start an hour ahead).
    await page.clock.install({ time: new Date("2026-12-02T12:05:00+05:00") });
    await openVenue(page);
    await page.locator("main").getByRole("button", { name: "Бронь стола" }).click();
    const dialog = page.locator("dialog[open]");
    const chosen = dialog
      .getByRole("group", { name: "Выберите время" })
      .locator('[aria-pressed="true"]');
    await expect(chosen).toHaveText("13:15");
    await page.clock.fastForward("15:00");
    await expect(chosen).toHaveText("13:30");
    await expect(dialog.getByRole("button", { name: "Найти свободный стол" })).toBeEnabled();
    await dialog.getByRole("button", { name: "Найти свободный стол" }).click();
    await expect(dialog.getByRole("button", { name: /Стол 1/ })).toBeVisible();
    await expect(chosen).toHaveText("13:30");
  });
});
