import { test as base, expect, type Page } from "@playwright/test";

/**
 * Shared test setup:
 * - blocks every request to MindTech hosts and fails the test if one was attempted;
 * - skips the Q1 splash (shown once per session) so tests start on the page itself.
 */
export const test = base.extend<{ blockedRequests: string[] }>({
  blockedRequests: [
    async ({ page }, use) => {
      const blocked: string[] = [];
      await page.route(/https?:\/\/([a-z0-9-]+\.)*mindtech\.kz\//, (route) => {
        blocked.push(route.request().url());
        return route.abort();
      });
      await page.addInitScript(() => {
        sessionStorage.setItem("q1-pickup:splash-shown", "1");
      });
      await use(blocked);
      expect(blocked, "requests to MindTech must never leave the test").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Opens the demo venue page and waits for its menu. */
export async function openVenue(page: Page) {
  await page.goto("/q1-demo/");
  await expect(page.getByRole("heading", { level: 1, name: "Demo Kitchen" })).toBeVisible();
  await expect(page.locator("main article").first()).toBeVisible();
}

/** Adds the tea with one lemon from the dish dialog. */
export async function addTea(page: Page, portions = 1) {
  await page.getByRole("button", { name: "Добавить Чай" }).first().click();
  const dialog = page.locator("dialog[open]");
  await dialog.getByRole("button", { name: "Добавить Лимон" }).click();
  for (let i = 1; i < portions; i++)
    await dialog
      .getByRole("group", { name: "Количество" })
      .getByRole("button", { name: "Добавить Чай" })
      .click();
  await dialog.getByRole("button", { name: /В корзину/ }).click();
  await expect(dialog).toHaveCount(0);
}

/** Fills the contact fields shared by checkout and booking. */
export async function fillContacts(page: Page) {
  const dialog = page.locator("dialog[open]");
  await dialog.getByLabel("Ваше имя").fill("Тест");
  await dialog.getByRole("textbox", { name: "Телефон" }).fill("7778908877");
  await dialog.getByRole("checkbox").check();
}
