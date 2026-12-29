import { expect, Locator, Page } from "@playwright/test";
import type { RegistrationPayload } from "../utils/test-data";
import { BasePage } from "./base.page";

export class RegisterPage extends BasePage {
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly confirmPasswordInput: Locator;
  readonly submitButton: Locator;
  readonly loginButton: Locator;

  constructor(page: Page) {
    super(page);
    this.firstNameInput = page.getByPlaceholder("First name");
    this.lastNameInput = page.getByPlaceholder("Last Name");
    this.usernameInput = page.getByPlaceholder("User name");
    this.passwordInput = page.getByPlaceholder("Password", { exact: true });
    this.confirmPasswordInput = page.getByPlaceholder("Confirm Password");
    this.submitButton = page
      .locator("form")
      .getByRole("button", { name: "Register", exact: true });
    this.loginButton = page
      .locator("mat-card-header")
      .getByRole("button", { name: "Login", exact: true });
  }

  async goto(): Promise<void> {
    await this.page.goto("/register");
    await expect(this.firstNameInput).toBeVisible();
  }

  /**
   * Fills username and dynamically waits for BookCart's async availability endpoint
   * (no fixed sleeps despite the app's internal ~2s debounce).
   */
  async fillUsernameAndWaitForCheck(username: string): Promise<boolean> {
    const expectedPath =
      `/api/user/validateusername/${encodeURIComponent(username)}`.toLowerCase();
    const checkPromise = this.page.waitForResponse(
      (res) =>
        res.url().toLowerCase().includes(expectedPath) &&
        res.request().method() === "GET",
    );
    await this.usernameInput.fill(username);
    await this.usernameInput.blur();
    const res = await checkPromise;
    expect(res.status()).toBe(200);
    return (await res.json()) as boolean;
  }

  async fillForm(
    payload: RegistrationPayload,
  ): Promise<{ usernameAvailable: boolean }> {
    await this.firstNameInput.fill(payload.firstName);
    await this.lastNameInput.fill(payload.lastName);
    const usernameAvailable = await this.fillUsernameAndWaitForCheck(
      payload.username,
    );
    await this.passwordInput.fill(payload.password);
    await this.confirmPasswordInput.fill(payload.confirmPassword);
    await this.page
      .getByRole("radio", { name: payload.gender, exact: true })
      .click();
    return { usernameAvailable };
  }

  async registerAndExpectSuccess(payload: RegistrationPayload): Promise<void> {
    const { usernameAvailable } = await this.fillForm(payload);
    expect(usernameAvailable).toBe(true);

    const registerResponse = this.page.waitForResponse(
      (res) =>
        res.url().toLowerCase().replace(/\/$/, "").endsWith("/api/user") &&
        res.request().method() === "POST",
    );
    await this.submitButton.click();
    const res = await registerResponse;
    expect(res.status()).toBe(200);
    await expect(this.page).toHaveURL(/\/login$/);
  }
}

