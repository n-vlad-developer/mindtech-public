import type { Page } from "@playwright/test";
import { expect, openVenue, test } from "./test";

const at = (page: Page, time: string) => page.clock.setFixedTime(new Date(time));
const bulbs = (page: Page) => page.locator("[data-bulb]");

test.describe("Новогодняя тема", () => {
  test("лампочка бьётся, Клодик её чинит и уходит", async ({ page }) => {
    await at(page, "2026-12-31T18:00:00+05:00");
    await openVenue(page);
    const bulb = bulbs(page).nth(3);
    await expect(bulb).toHaveAttribute("data-bulb", "lit");
    await bulb.click();
    await expect(bulb).toHaveAttribute("data-bulb", "broken");
    await expect(page.getByText("Ой-ой, бегу чинить!")).toBeVisible();
    await expect(bulb).toHaveAttribute("data-bulb", "lit", { timeout: 12_000 });
    await expect(page.getByText("Готово! С Новым годом!")).toBeVisible();
    await expect(page.locator("[data-pose]")).toBeHidden({ timeout: 12_000 });
  });

  test("тема не мешает нажимать: блюдо открывается, пока идёт снег", async ({ page }) => {
    await at(page, "2027-01-14T23:59:00+05:00"); // the last evening
    await openVenue(page);
    await expect(bulbs(page).first()).toBeVisible();
    await page.getByRole("button", { name: "Добавить Чай" }).first().click();
    await expect(page.locator("dialog[open]")).toBeVisible();
  });

  test("после 14 января темы нет и её код не скачивается", async ({ page }) => {
    const loaded: string[] = [];
    page.on("request", (r) => {
      if (/FestiveTheme|Garland|Snow/.test(r.url())) loaded.push(r.url());
    });
    await at(page, "2027-01-15T00:00:00+05:00");
    await openVenue(page);
    await page.waitForTimeout(500);
    await expect(bulbs(page)).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-festive");
    expect(loaded).toEqual([]);
  });
});
