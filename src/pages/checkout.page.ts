import { expect, Locator, Page } from "@playwright/test";
import type { ShippingAddress } from "../utils/test-data";
import { BasePage } from "./base.page";

export class CheckoutPage extends BasePage {
  readonly nameInput: Locator;
  readonly addressLine1Input: Locator;
  readonly addressLine2Input: Locator;
  readonly pincodeInput: Locator;
  readonly stateInput: Locator;
  readonly placeOrderButton: Locator;
  readonly cancelButton: Locator;
  readonly orderSummaryHeading: Locator;
  readonly grandTotalRow: Locator;

  constructor(page: Page) {
    super(page);
    this.nameInput = page.getByPlaceholder("Name");
    this.addressLine1Input = page.getByPlaceholder("Address Line 1");
    this.addressLine2Input = page.getByPlaceholder("Address Line 2");
    this.pincodeInput = page.getByPlaceholder("Pincode");
    this.stateInput = page.getByPlaceholder("State");
    this.placeOrderButton = page.getByRole("button", {
      name: "Place Order",
      exact: true,
    });
    this.cancelButton = page.getByRole("button", {
      name: "Cancel",
      exact: true,
    });
    this.orderSummaryHeading = page.getByText("Order Summary", { exact: true });
    this.grandTotalRow = page
      .locator("app-checkout tfoot tr")
      .filter({ hasText: "Grand Total" });
  }

  async fillShippingAddress(address: ShippingAddress): Promise<void> {
    await this.nameInput.fill(address.name);
    await this.addressLine1Input.fill(address.addressLine1);
    await this.addressLine2Input.fill(address.addressLine2);
    await this.pincodeInput.fill(address.pincode);
    await this.stateInput.fill(address.state);
  }

  async placeOrder(): Promise<void> {
    const checkoutResponse = this.page.waitForResponse(
      (res) =>
        res.url().toLowerCase().includes("/api/checkout/") &&
        res.request().method() === "POST",
    );
    await this.placeOrderButton.click();
    const res = await checkoutResponse;
    expect(res.status()).toBe(200);
    await expect(this.page).toHaveURL(/\/myorders$/);
  }
}

