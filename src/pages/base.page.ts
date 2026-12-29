import { expect, Locator, Page } from "@playwright/test";

export class BasePage {
  readonly brandButton: Locator;
  readonly searchInput: Locator;
  readonly loginNavButton: Locator;
  readonly cartNavButton: Locator;
  readonly wishlistNavButton: Locator;
  readonly toolbar: Locator;

  constructor(protected readonly page: Page) {
    this.toolbar = page.locator("mat-toolbar");
    this.brandButton = this.toolbar.getByRole("button", { name: /Book Cart/i });
    this.searchInput = this.toolbar.getByPlaceholder("Search books or authors");
    this.loginNavButton = this.toolbar.getByRole("button", {
      name: "Login",
      exact: true,
    });
    this.cartNavButton = this.toolbar
      .locator("button")
      .filter({ has: page.locator("mat-icon", { hasText: "shopping_cart" }) });
    this.wishlistNavButton = this.toolbar
      .locator("button")
      .filter({ has: page.locator("mat-icon", { hasText: "favorite" }) });
  }

  async goToHome(): Promise<void> {
    await this.brandButton.click();
    await expect(this.page).toHaveURL(/\/$/);
  }

  async goToLogin(): Promise<void> {
    await this.loginNavButton.click();
    await expect(this.page).toHaveURL(/\/login$/);
  }

  async goToCart(): Promise<void> {
    await this.cartNavButton.click();
    await expect(this.page).toHaveURL(/\/shopping-cart$/);
  }

  async goToWishlist(): Promise<void> {
    await this.wishlistNavButton.click();
    await expect(this.page).toHaveURL(/\/wishlist$/);
  }

  async searchByEnter(query: string): Promise<void> {
    await this.searchInput.click();
    await this.searchInput.fill(query);
    await this.searchInput.press("Enter");
  }

  async searchAndSelectSuggestion(
    partialQuery: string,
    expectedOption: string,
  ): Promise<void> {
    await this.searchInput.click();
    await this.searchInput.fill(partialQuery);
    const option = this.page.getByRole("option", { name: expectedOption });
    await expect(option).toBeVisible();
    await option.click();
  }

  async openUserMenu(username: string): Promise<void> {
    const trigger = this.toolbar.getByText(username, { exact: true });
    await expect(trigger).toBeVisible();
    await trigger.click();
  }

  async goToMyOrders(username: string): Promise<void> {
    await this.openUserMenu(username);
    await this.page.getByRole("menuitem", { name: "My Orders" }).click();
    await expect(this.page).toHaveURL(/\/myorders$/);
  }

  async logout(username: string): Promise<void> {
    await this.openUserMenu(username);
    await this.page.getByRole("menuitem", { name: "Logout" }).click();
    await expect(this.page).toHaveURL(/\/login$/);
  }

  async expectCartBadgeCount(count: number): Promise<void> {
    await expect(
      this.cartNavButton.locator(".mat-badge-content"),
    ).toHaveText(String(count));
  }

  async expectSnackbar(message: string | RegExp): Promise<void> {
    const snackbar = this.page.getByText(message);
    await expect(snackbar).toBeVisible();
  }
}

