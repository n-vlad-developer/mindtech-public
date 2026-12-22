import type { Page } from "@playwright/test";
import { addTea, expect, openVenue, test } from "./test";

/**
 * Screenshot tests of the key screens, used to check that refactoring does not change the
 * design. Baselines are made on Windows (fonts render differently elsewhere); update them
 * with `npm run test:visual -- --update-snapshots` after an intended design change.
 */
test.skip(process.platform !== "win32", "baseline screenshots are made on Windows");

// Wednesday noon in Karaganda: the venue is open, slots are the same on every run.
const NOW = new Date("2026-12-02T12:00:00+05:00");

async function ready(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  // Notices are timed and float over everything; they have their own e2e checks.
  await page.addStyleTag({ content: "[popover] { display: none !important; }" });
  await page.mouse.move(0, 0);
}

// Instant scrolling (the booking list scrolls to the found tables): the same final view every run.
test.use({ reducedMotion: "reduce" });

test.describe("Скриншоты @visual", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(NOW);
  });

  test("каталог", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("region", { name: "В центре внимания" })).toBeVisible();
    await ready(page);
    await expect(page).toHaveScreenshot("catalog.png", { fullPage: true });
  });

  test("меню и окно блюда", async ({ page }) => {
    await openVenue(page);
    await ready(page);
    await expect(page).toHaveScreenshot("menu.png", { fullPage: true });
    await page.getByRole("button", { name: "Добавить Чай" }).first().click();
    await page
      .locator("dialog[open]")
      .getByRole("checkbox", { name: /^Лимон/ })
      .click();
    await ready(page);
    await expect(page.locator("dialog[open]")).toHaveScreenshot("dish.png");
  });

  test("корзина и оформление", async ({ page }) => {
    await openVenue(page);
    await addTea(page, 2);
    await page.getByRole("button", { name: /^Корзина:/ }).click();
    const dialog = page.locator("dialog[open]");
    await ready(page);
    await expect(dialog).toHaveScreenshot("cart.png");
    await dialog.getByRole("button", { name: "К оформлению" }).click();
    await expect(dialog.getByRole("group", { name: "Выберите время" })).toBeVisible();
    await ready(page);
    await expect(dialog).toHaveScreenshot("checkout.png");
  });

  test("бронь", async ({ page }) => {
    await openVenue(page);
    await page.locator("main").getByRole("button", { name: "Бронь стола" }).click();
    const dialog = page.locator("dialog[open]");
    await dialog.getByRole("button", { name: "Найти свободный стол" }).click();
    await expect(dialog.getByRole("button", { name: /Стол 1/ })).toBeVisible();
    await ready(page);
    await expect(dialog).toHaveScreenshot("booking.png");
  });
});
