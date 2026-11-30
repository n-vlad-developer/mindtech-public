import { addTea, expect, openVenue, test } from "./test";

test.describe("Телефон @mobile", () => {
  test("шапка: знак Q1 слева, поиск под ним", async ({ page }) => {
    await page.goto("/");
    const header = page.locator("header");
    const logo = header.getByRole("link", { name: /на главную/ });
    const search = header.getByRole("searchbox");
    await expect(logo).toBeVisible();
    const [logoBox, searchBox] = [await logo.boundingBox(), await search.boundingBox()];
    expect(logoBox!.x).toBeLessThan(40);
    expect(searchBox!.y).toBeGreaterThan(logoBox!.y + logoBox!.height - 4);
    // The wordmark text is hidden on phones, only the mark stays.
    await expect(header.getByText("Pickup and Delivery")).toBeHidden();
  });

  test("нижняя кнопка корзины открывает корзину", async ({ page }) => {
    await openVenue(page);
    await addTea(page);
    const mobileCart = page.getByRole("button", { name: /Корзина\s*1/ });
    await expect(mobileCart).toBeVisible();
    await expect(page.getByRole("button", { name: /^Корзина: 1,/ })).toBeHidden();
    await mobileCart.click();
    await expect(page).toHaveURL(/\/q1-demo\/cart$/);
    await expect(page.locator("dialog[open]").getByText("Чай").first()).toBeVisible();
  });
});
