import { test as base, expect } from "@playwright/test";
import { BookCartApi, LoginResponseDto } from "../api/bookcart-api";
import { BookDetailsPage } from "../pages/book-details.page";
import { CartPage } from "../pages/cart.page";
import { CheckoutPage } from "../pages/checkout.page";
import { HomePage } from "../pages/home.page";
import { LoginPage } from "../pages/login.page";
import { OrdersPage } from "../pages/orders.page";
import { RegisterPage } from "../pages/register.page";
import { buildUserRegistration, RegistrationPayload } from "../utils/test-data";

export interface TestUserContext {
  credentials: RegistrationPayload;
  session: LoginResponseDto;
}

interface BookCartFixtures {
  api: BookCartApi;
  homePage: HomePage;
  bookDetailsPage: BookDetailsPage;
  loginPage: LoginPage;
  registerPage: RegisterPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  ordersPage: OrdersPage;
  registeredUser: TestUserContext;
  authenticatedUser: TestUserContext;
}

export const test = base.extend<BookCartFixtures>({
  api: async ({ request }, use) => {
    await use(new BookCartApi(request));
  },

  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  bookDetailsPage: async ({ page }, use) => {
    await use(new BookDetailsPage(page));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page));
  },

  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },

  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },

  ordersPage: async ({ page }, use) => {
    await use(new OrdersPage(page));
  },

  registeredUser: async ({ api }, use) => {
    const credentials = buildUserRegistration();
    const session = await api.registerAndLogin(credentials);
    await use({ credentials, session });
    // Cleanup: clear server-side cart/wishlist so isolated test users leave minimal state
    await api.clearCart(session.userDetails.userId);
    await api.clearWishlist(session.userDetails.userId, session.token);
  },

  authenticatedUser: async ({ page, registeredUser }, use) => {
    // Seed JWT into localStorage cleanly on the app origin, then load Home so Angular hydrates NgRx state
    await page.addInitScript(
      ({ token }: { token: string }) => {
        window.localStorage.setItem("authToken", token);
      },
      { token: registeredUser.session.token },
    );
    await page.goto("/");
    await expect(
      page
        .locator("mat-toolbar")
        .getByText(registeredUser.credentials.username, { exact: true }),
    ).toBeVisible();
    await use(registeredUser);
  },
});

export { expect };

