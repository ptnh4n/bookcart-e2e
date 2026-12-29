import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

export class HomePage extends BasePage {
  readonly bookCards: Locator;
  readonly categoryList: Locator;
  readonly emptyStateHeading: Locator;
  readonly priceSlider: Locator;

  constructor(page: Page) {
    super(page);
    this.bookCards = page.locator("app-book-card");
    this.categoryList = page.locator("app-book-filter");
    this.emptyStateHeading = page.getByRole("heading", {
      name: "No books found.",
    });
    this.priceSlider = page.locator("app-price-filter").getByRole("slider");
  }

  async goto(): Promise<void> {
    const booksResponse = this.page.waitForResponse((res) => {
      const url = res.url().toLowerCase();
      return (
        url.includes("/api/book") &&
        !url.includes("getcategorieslist") &&
        !url.includes("getsimilarbooks") &&
        res.request().method() === "GET"
      );
    });
    await this.page.goto("/");
    const res = await booksResponse;
    expect(res.status()).toBe(200);
    await expect(this.bookCards.first()).toBeVisible();
  }

  async selectCategory(categoryName: string): Promise<void> {
    await this.categoryList.getByText(categoryName, { exact: true }).click();
    if (categoryName === "All Categories") {
      await expect(this.page).toHaveURL(/\/$/);
    } else {
      const slug = categoryName.toLowerCase();
      await expect(this.page).toHaveURL(
        new RegExp(`/filter\\?category=${slug}$`),
      );
    }
  }

  cardForBook(title: string): Locator {
    return this.bookCards.filter({ hasText: title });
  }

  async openBookDetails(title: string): Promise<void> {
    await this.cardForBook(title)
      .getByRole("link", { name: title, exact: true })
      .click();
    await expect(this.page).toHaveURL(/\/books\/details\/\d+$/);
  }

  async addBookToCart(title: string): Promise<void> {
    const addResponse = this.page.waitForResponse(
      (res) =>
        res.url().toLowerCase().includes("/api/shoppingcart/addtocart/") &&
        res.request().method() === "POST",
    );
    await this.cardForBook(title)
      .getByRole("button", { name: /Add to Cart/i })
      .click();
    const res = await addResponse;
    expect(res.status()).toBe(200);
  }

  async getVisibleBookTitles(): Promise<string[]> {
    const cards = this.bookCards;
    const count = await cards.count();
    const titles: string[] = [];
    for (let i = 0; i < count; i++) {
      const text = await cards.nth(i).locator("strong").innerText();
      titles.push(text.trim());
    }
    return titles;
  }
}

