import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

export class OrdersPage extends BasePage {
  readonly heading: Locator;
  readonly searchInput: Locator;
  readonly orderRows: Locator;
  readonly emptyStateHeading: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByText("My Orders", { exact: true });
    this.searchInput = page.locator("app-my-orders").getByPlaceholder("Search");
    this.orderRows = page.locator("app-my-orders tr.example-element-row");
    this.emptyStateHeading = page.getByText(
      "Looks like you have not placed any orders !!!",
    );
  }

  async goto(): Promise<void> {
    await this.page.goto("/myorders");
    await expect(this.heading).toBeVisible();
  }

  async expandFirstOrder(): Promise<void> {
    await expect(this.orderRows.first()).toBeVisible();
    await this.orderRows.first().click();
  }

  async filterOrders(query: string): Promise<void> {
    await this.searchInput.fill(query);
  }
}

