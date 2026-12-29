import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

export class BookDetailsPage extends BasePage {
  readonly heading: Locator;
  readonly addToCartButton: Locator;
  readonly wishlistButton: Locator;
  readonly coverImage: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByText("Book Details", { exact: true });
    this.addToCartButton = page.getByRole("button", { name: /Add to Cart/i });
    this.wishlistButton = page
      .locator("app-book-details")
      .getByRole("button", { name: /wishlist/i });
    this.coverImage = page.locator("app-book-details img").first();
  }

  private metadataCell(label: string): Locator {
    return pageMetadataRow(this.page, label).getByRole("cell").nth(1);
  }

  async getTitle(): Promise<string> {
    return (await this.metadataCell("Title").innerText()).trim();
  }

  async getAuthor(): Promise<string> {
    return (await this.metadataCell("Author").innerText()).trim();
  }

  async getCategory(): Promise<string> {
    return (await this.metadataCell("Category").innerText()).trim();
  }

  async expectBookMetadata(expected: {
    title: string;
    author: string;
    category: string;
  }): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.metadataCell("Title")).toHaveText(expected.title);
    await expect(this.metadataCell("Author")).toHaveText(expected.author);
    await expect(this.metadataCell("Category")).toHaveText(expected.category);
  }

  async addToCart(): Promise<void> {
    const addResponse = this.page.waitForResponse(
      (res) =>
        res.url().toLowerCase().includes("/api/shoppingcart/addtocart/") &&
        res.request().method() === "POST",
    );
    await this.addToCartButton.click();
    const res = await addResponse;
    expect(res.status()).toBe(200);
  }
}

function pageMetadataRow(page: Page, label: string): Locator {
  return page
    .locator("app-book-details table tbody tr")
    .filter({ has: page.locator("strong", { hasText: label }) });
}

