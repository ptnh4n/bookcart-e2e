import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

export class CartPage extends BasePage {
  readonly clearCartButton: Locator;
  readonly checkoutButton: Locator;
  readonly emptyCartHeading: Locator;
  readonly continueShoppingButton: Locator;
  readonly cartRows: Locator;

  constructor(page: Page) {
    super(page);
    this.clearCartButton = page.getByRole("button", {
      name: "Clear cart",
      exact: true,
    });
    this.checkoutButton = page.getByRole("button", {
      name: "CheckOut",
      exact: true,
    });
    this.emptyCartHeading = page.getByText("Your shopping cart is empty.");
    this.continueShoppingButton = page.getByRole("button", {
      name: "Continue shopping",
      exact: true,
    });
    this.cartRows = page.locator("app-shoppingcart table tbody tr");
  }

  async goto(): Promise<void> {
    await this.page.goto("/shopping-cart");
    await expect(
      this.page.getByText("Shopping cart", { exact: true }),
    ).toBeVisible();
  }

  rowForBook(title: string): Locator {
    return this.cartRows.filter({ hasText: title });
  }

  async incrementQuantity(title: string): Promise<void> {
    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/ShoppingCart/AddToCart/") &&
        res.request().method() === "POST",
    );
    await this.rowForBook(title)
      .getByRole("button", { name: /add_circle/i })
      .click();
    const res = await responsePromise;
    expect(res.status()).toBe(200);
  }

  async decrementQuantity(title: string): Promise<void> {
    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/ShoppingCart/") &&
        res.request().method() === "PUT",
    );
    await this.rowForBook(title)
      .getByRole("button", { name: /remove_circle/i })
      .click();
    const res = await responsePromise;
    expect(res.status()).toBe(200);
  }

  async removeItem(title: string): Promise<void> {
    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().match(/\/api\/ShoppingCart\/\d+\/\d+$/) !== null &&
        res.request().method() === "DELETE",
    );
    await this.rowForBook(title)
      .getByRole("button", { name: /delete/i })
      .click();
    const res = await responsePromise;
    expect(res.status()).toBe(200);
  }

  async clearCart(): Promise<void> {
    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().match(/\/api\/ShoppingCart\/\d+$/) !== null &&
        res.request().method() === "DELETE",
    );
    await this.clearCartButton.click();
    const res = await responsePromise;
    expect(res.status()).toBe(200);
    await expect(this.emptyCartHeading).toBeVisible();
  }

  async expectQuantity(title: string, quantity: number): Promise<void> {
    const row = this.rowForBook(title);
    await expect(row).toBeVisible();
    await expect(row.getByRole("cell").nth(3)).toContainText(String(quantity));
  }

  async expectDecrementDisabled(title: string): Promise<void> {
    await expect(
      this.rowForBook(title).getByRole("button", { name: /remove_circle/i }),
    ).toBeDisabled();
  }

  async getCartTotalText(): Promise<string> {
    const totalLabel = this.page.getByText("Cart Total:", { exact: true });
    await expect(totalLabel).toBeVisible();
    return (await this.page.locator("app-shoppingcart").innerText()).trim();
  }
}
