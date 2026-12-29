import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

export class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly registerButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByPlaceholder("Username");
    this.passwordInput = page.getByPlaceholder("Password");
    this.submitButton = page
      .locator("form")
      .getByRole("button", { name: "Login", exact: true });
    this.registerButton = page.getByRole("button", {
      name: "Register",
      exact: true,
    });
    this.errorMessage = page.getByText(
      "Login Failed. Username or Password is incorrect.",
    );
  }

  async goto(): Promise<void> {
    await this.page.goto("/login");
    await expect(this.usernameInput).toBeVisible();
  }

  async login(username: string, password: string): Promise<number> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().toLowerCase().includes("/api/login") &&
        res.request().method() === "POST",
    );
    await this.submitButton.click();
    const res = await responsePromise;
    return res.status();
  }

  async goToRegister(): Promise<void> {
    await this.registerButton.click();
    await expect(this.page).toHaveURL(/\/register$/);
  }
}

