import { expect, test } from "../../src/fixtures/test-fixtures";
import type { CartItemDto } from "../../src/api/bookcart-api";
import {
  buildShippingAddress,
  SEEDED_BOOK_TITLE,
} from "../../src/utils/test-data";

test.describe("Checkout Process", () => {
  test("redirects unauthenticated users from /checkout to /login", async ({
    page,
    loginPage,
  }) => {
    await page.goto("/checkout");
    await expect(page).toHaveURL(/\/login(\?returnUrl=.*checkout.*)?$/i);
    await expect(loginPage.usernameInput).toBeVisible();
  });

  test("validates required fields and pincode format on checkout", async ({
    authenticatedUser,
    api,
    cartPage,
    checkoutPage,
    page,
  }) => {
    const [book] = await api.getAllBooks();
    await api.addToCart(authenticatedUser.session.userDetails.userId, book.bookId);

    await cartPage.goto();
    await cartPage.checkoutButton.click();
    await expect(page).toHaveURL(/\/checkout$/);

    await checkoutPage.pincodeInput.fill("01234");
    await checkoutPage.pincodeInput.blur();
    await expect(
      page.getByText("Pincode must have 6 digits only and cannot start with 0"),
    ).toBeVisible();

    await checkoutPage.nameInput.focus();
    await checkoutPage.nameInput.blur();
    await expect(page.getByText("Name is required")).toBeVisible();
  });

  test("completes checkout, clears cart, and displays the order in My Orders", async ({
    authenticatedUser,
    api,
    homePage,
    cartPage,
    checkoutPage,
    ordersPage,
    page,
  }) => {
    const books = await api.getAllBooks();
    const book = books.find((b) => b.title === SEEDED_BOOK_TITLE) ?? books[0];
    const address = buildShippingAddress();

    await homePage.addBookToCart(book.title);
    await homePage.goToCart();
    await cartPage.checkoutButton.click();
    await expect(page).toHaveURL(/\/checkout$/);

    await expect(checkoutPage.orderSummaryHeading).toBeVisible();
    await expect(checkoutPage.grandTotalRow).toBeVisible();

    await checkoutPage.fillShippingAddress(address);
    await checkoutPage.placeOrder();
    await checkoutPage.expectSnackbar("Order placed successfully!!!");

    await expect(ordersPage.heading).toBeVisible();
    await ordersPage.expandFirstOrder();
    await expect(page.getByRole("link", { name: book.title })).toBeVisible();

    await expect
      .poll(async () => {
        const res = await api.getCart(
          authenticatedUser.session.userDetails.userId,
        );
        const items = (await res.json()) as CartItemDto[];
        return items.length;
      })
      .toBe(0);
  });

  test("returns to shopping cart when clicking Cancel on checkout", async ({
    authenticatedUser,
    api,
    cartPage,
    checkoutPage,
    page,
  }) => {
    const [book] = await api.getAllBooks();
    await api.addToCart(authenticatedUser.session.userDetails.userId, book.bookId);

    await cartPage.goto();
    await cartPage.checkoutButton.click();
    await expect(page).toHaveURL(/\/checkout$/);

    await checkoutPage.cancelButton.click();
    await expect(page).toHaveURL(/\/shopping-cart$/);
    await expect(cartPage.rowForBook(book.title)).toBeVisible();
  });
});
