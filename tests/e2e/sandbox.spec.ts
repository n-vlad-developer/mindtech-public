import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./test";

const tap = async (target: Locator, times: number) => {
  for (let i = 0; i < times; i++) await target.click();
};
const storedEnv = (page: Page) => page.evaluate(() => localStorage.getItem("q1:api-env"));

test.describe("Тестовый режим", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("region", { name: "В центре внимания" }).getByText("Demo Kitchen"),
    ).toBeVisible();
  });

  test("десять нажатий подряд по подписи в подвале включают sandbox и выключают", async ({
    page,
  }) => {
    const label = page.locator("footer").getByText(/^Q1 · /);
    const banner = page
      .getByRole("status")
      .filter({ hasText: "Тестовый режим · test.mindtech.kz" });
    await expect(label).toHaveText("Q1 · Engineered by MindTech");

    // Nine taps are not enough.
    await tap(label, 9);
    await page.waitForTimeout(1000);
    await expect(label).toHaveText("Q1 · Engineered by MindTech");
    expect(await storedEnv(page)).toBeNull();

    // Exactly ten in a row: the page reloads on the test backend.
    await Promise.all([page.waitForEvent("load"), tap(label, 10)]);
    await expect(label).toHaveText("Q1 · SANDBOX · test.mindtech.kz");
    await expect(banner).toBeVisible();
    expect(await storedEnv(page)).toBe("sandbox");

    // The mode survives a reload.
    await page.reload();
    await expect(banner).toBeVisible();

    // Ten more: back to the live backend.
    await page.waitForTimeout(1000);
    await Promise.all([page.waitForEvent("load"), tap(label, 10)]);
    await expect(label).toHaveText("Q1 · Engineered by MindTech");
    await expect(banner).toHaveCount(0);
    expect(await storedEnv(page)).toBeNull();
  });

  test("обычный темп нажатий тоже включает, текст не выделяется", async ({ page }) => {
    const label = page.locator("footer").getByText(/^Q1 · /);
    for (let i = 0; i < 9; i++) {
      await label.click();
      await page.waitForTimeout(600);
    }
    expect(await page.evaluate(() => getSelection()?.toString() ?? "")).toBe("");
    await Promise.all([page.waitForEvent("load"), label.click()]);
    expect(await storedEnv(page)).toBe("sandbox");
  });

  test("пауза между нажатиями начинает счёт заново", async ({ page }) => {
    const label = page.locator("footer").getByText(/^Q1 · /);
    await tap(label, 6);
    await page.waitForTimeout(1200);
    await tap(label, 6);
    await page.waitForTimeout(1000);
    await expect(label).toHaveText("Q1 · Engineered by MindTech");
    expect(await storedEnv(page)).toBeNull();
  });
});
