import { addTea, expect, openVenue, test } from "./test";

test.describe("Устойчивость", () => {
  test("часть приложения не загрузилась: одна перезагрузка, затем экран с кнопкой", async ({
    page,
  }) => {
    await openVenue(page);
    await addTea(page);
    // As after a new release: the old page asks for a file that is no longer there.
    let loads = 0;
    page.on("load", () => loads++);
    await page.route(/CartPanel\.tsx/, (route) => route.abort());
    await page.goto("/q1-demo/cart");
    const alert = page.getByRole("alert").filter({ hasText: "Что-то пошло не так" });
    await expect(alert).toBeVisible();
    await expect(alert).toContainText("корзина сохранится");
    expect(loads).toBe(2); // the page reloaded itself once, then stopped

    await page.unroute(/CartPanel\.tsx/);
    await alert.getByRole("button", { name: "Обновить страницу" }).click();
    await expect(page.locator("dialog[open]").getByText("Чай").first()).toBeVisible();
  });
});
