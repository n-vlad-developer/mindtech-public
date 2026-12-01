import { expect, test } from "./test";

test.describe("Каталог", () => {
  test("показывает заведение в карусели и оффер", async ({ page }) => {
    await page.goto("/");
    const carousel = page.getByRole("region", { name: "В центре внимания" });
    await expect(carousel.getByText("Demo Kitchen")).toBeVisible();
    await expect(page.getByText("Закажите заранее и заберите без очереди")).toBeVisible();
    await expect(page.getByText("Скидка до 10% на самовывоз")).toHaveCount(0); // pickup is off in the catalog
  });

  test("поиск находит заведение и блюдо", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("searchbox", { name: "Поиск заведений" }).fill("demo");
    await expect(
      page.locator("main ul").getByRole("heading", { name: "Demo Kitchen" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Блюда" })).toBeVisible();
    await expect(page.locator("main").getByText("Чай")).toBeVisible();
  });

  test("фильтр без совпадений предлагает сбросить и сохраняется в адресе", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Самовывоз" }).click();
    await expect(page).toHaveURL(/\?pickup=1$/);
    await expect(page.getByText("Под фильтры ничего не подходит")).toBeVisible();
    await page.getByRole("button", { name: "Сбросить фильтры" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("region", { name: "В центре внимания" })).toBeVisible();
  });

  test("переключение языка", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Выбрать язык/ }).click();
    await page.getByRole("menuitemradio", { name: "English" }).click();
    await expect(page.getByText("Order ahead and skip the line")).toBeVisible();
    await expect(page).toHaveTitle(/Q1 Pickup/);
  });

  test("ошибка загрузки и повтор", async ({ page }) => {
    let fail = true;
    await page.route("**/api/guest/public/?*", (route) =>
      fail ? route.abort("failed") : route.fallback(),
    );
    await page.goto("/");
    await expect(page.getByText("Не удалось загрузить заведения")).toBeVisible();
    fail = false;
    await page.getByRole("button", { name: "Повторить" }).click();
    await expect(page.getByRole("region", { name: "В центре внимания" })).toBeVisible();
  });

  test("переход в заведение без перезагрузки и назад", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => ((window as unknown as { marker: number }).marker = 1));
    await page.getByRole("region", { name: "В центре внимания" }).getByRole("link").first().click();
    await expect(page).toHaveURL(/\/q1-demo\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Demo Kitchen" })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { marker?: number }).marker)).toBe(1);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
  });

  test("несуществующее заведение: понятное сообщение, без повторных запросов", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/public/no-such-place/")) requests.push(r.url());
    });
    await page.clock.install();
    await page.goto("/no-such-place/");
    await expect(
      page.getByRole("heading", { level: 1, name: "Заведение не найдено" }),
    ).toBeVisible();
    await expect(page).toHaveTitle("Заведение не найдено | Q1");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    const count = requests.length;
    await page.clock.fastForward("02:00");
    expect(requests.length).toBe(count);
    await page.getByRole("link", { name: "Все заведения" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });
});
