import { expect, openVenue, test } from "./test";

test.describe("SEO и мета-теги", () => {
  test("каталог: заголовок, описание, canonical, превью", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Q1 Самовывоз — заведения Караганды");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /^http:\/\/127\.0\.0\.1:\d+\/$/,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      "/brand/og-image.png",
    );
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      "href",
      "/manifest.webmanifest",
    );
    const manifest = await (await page.request.get("/manifest.webmanifest")).json();
    expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(
      expect.arrayContaining(["192x192", "512x512"]),
    );
  });

  test("заведение: свой заголовок, canonical без панели, JSON-LD Restaurant", async ({ page }) => {
    await openVenue(page);
    await expect(page).toHaveTitle("Demo Kitchen — меню и самовывоз | Q1");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      "Добро пожаловать",
    );
    await page.locator("main").getByRole("button", { name: "Забронировать стол" }).click();
    await expect(page).toHaveURL(/\/q1-demo\/booking$/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/q1-demo\/$/);
    const ld = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').textContent()) || "{}",
    );
    expect(ld["@type"]).toBe("Restaurant");
    expect(ld.name).toBe("Demo Kitchen");
    expect(ld.openingHoursSpecification).toHaveLength(7);
    expect(ld.acceptsReservations).toBe(true);
  });

  test("возврат в каталог убирает JSON-LD и возвращает заголовок", async ({ page }) => {
    await openVenue(page);
    await page.getByRole("link", { name: "Все заведения" }).click();
    await expect(page).toHaveTitle("Q1 Самовывоз — заведения Караганды");
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
  });
});
