import { expect, Page, test } from "@playwright/test";
import { HomePage } from "../../src/pages/home.page";
import { LoginPage } from "../../src/pages/login.page";
import { CartPage } from "../../src/pages/cart.page";
import { SEEDED_BOOK_TITLE } from "../../src/utils/test-data";

async function waitForImagesLoaded(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(
      imgs.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise<void>((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        });
      }),
    );
  });
}

function externalNavIcons(page: Page) {
  return [page.locator('img[alt="Swagger icon"]')];
}

test.describe("Visual Regression Suite", () => {
  test("home catalog layout matches baseline", async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();
    await waitForImagesLoaded(page);

    await expect(page).toHaveScreenshot("home-catalog.png", {
      fullPage: true,
      mask: externalNavIcons(page),
    });
  });

  test("login page layout matches baseline", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await waitForImagesLoaded(page);

    await expect(page).toHaveScreenshot("login-page.png", {
      mask: externalNavIcons(page),
    });
  });

  test("book details layout matches baseline", async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();
    await homePage.openBookDetails(SEEDED_BOOK_TITLE);
    await expect(page.getByText("Book Details", { exact: true })).toBeVisible();
    await waitForImagesLoaded(page);

    await expect(page).toHaveScreenshot("book-details.png", {
      mask: externalNavIcons(page),
    });
  });

  test("empty shopping cart layout matches baseline", async ({ page }) => {
    const cartPage = new CartPage(page);
    await cartPage.goto();
    await expect(cartPage.emptyCartHeading).toBeVisible();
    await waitForImagesLoaded(page);

    await expect(page).toHaveScreenshot("empty-cart.png", {
      mask: externalNavIcons(page),
    });
  });
});

