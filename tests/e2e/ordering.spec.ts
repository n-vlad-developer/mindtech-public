import { addTea, expect, fillContacts, openVenue, test } from "./test";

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

    await expect(page.getByRole("status").filter({ hasText: "Добавлено: Чай" })).toBeVisible();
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
});

test.describe("Бронь стола", () => {
  test("поиск стола, бронь, отмена", async ({ page }) => {
    await openVenue(page);
    await page.getByRole("button", { name: "Забронировать стол" }).click();
    await expect(page).toHaveURL(/\/q1-demo\/booking$/);
    const dialog = page.locator("dialog[open]");
    await expect(
      dialog.getByRole("group", { name: "Выберите время" }).locator('[aria-pressed="true"]'),
    ).toHaveCount(1);

    await dialog.getByRole("button", { name: "Найти свободный стол" }).click();
    await expect(dialog.getByRole("button", { name: "Весь VIP-зал" })).toBeVisible();
    await dialog.getByRole("button", { name: /Стол 1/ }).click();
    await expect(dialog.getByRole("heading", { name: "Детали бронирования" })).toBeVisible();

    await fillContacts(page);
    await dialog.getByRole("button", { name: "Подтвердить бронь" }).click();
    await expect(dialog.getByRole("heading", { name: "Ожидает подтверждения" })).toBeVisible();
    await expect(dialog.getByText(/Моя бронь #\d+/)).toBeVisible();

    await dialog.getByRole("button", { name: "Отменить бронь" }).click();
    await dialog.getByRole("button", { name: "Да, отменить" }).click();
    await expect(dialog.getByRole("heading", { name: "Бронь отменена" })).toBeVisible();
  });
});
