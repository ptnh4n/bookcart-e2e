import { expect, test } from "../../src/fixtures/test-fixtures";
import {
  SECOND_SEEDED_BOOK_TITLE,
  SEEDED_BOOK_TITLE,
} from "../../src/utils/test-data";

test.describe("Shopping Cart Management", () => {
  test("guest can add a book from catalog and view it in cart", async ({
    homePage,
    cartPage,
    api,
    page,
  }) => {
    const books = await api.getAllBooks();
    const book = books.find((b) => b.title === SEEDED_BOOK_TITLE) ?? books[0];

    await homePage.goto();
    await homePage.addBookToCart(book.title);
    await homePage.expectSnackbar("One Item added to cart");
    await homePage.expectCartBadgeCount(1);

    await homePage.goToCart();
    await expect(cartPage.rowForBook(book.title)).toBeVisible();
    await cartPage.expectQuantity(book.title, 1);

    // Cleanup guest temporary server-side cart
    const tempUserId = await page.evaluate(() =>
      window.localStorage.getItem("userId"),
    );
    if (tempUserId) {
      await api.clearCart(Number(tempUserId));
    }
  });

  test("adds a book from the Book Details page", async ({
    authenticatedUser,
    api,
    homePage,
    bookDetailsPage,
    cartPage,
  }) => {
    const books = await api.getAllBooks();
    const book = books.find((b) => b.title === SEEDED_BOOK_TITLE) ?? books[0];

    await homePage.openBookDetails(book.title);
    await bookDetailsPage.addToCart();
    await bookDetailsPage.expectSnackbar("One Item added to cart");
    await bookDetailsPage.expectCartBadgeCount(1);

    await bookDetailsPage.goToCart();
    await expect(cartPage.rowForBook(book.title)).toBeVisible();
    expect(authenticatedUser.session.userDetails.userId).toBeGreaterThan(0);
  });

  test("increments, decrements, and prevents reducing below 1", async ({
    authenticatedUser,
    api,
    cartPage,
  }) => {
    const books = await api.getAllBooks();
    const book = books.find((b) => b.title === SEEDED_BOOK_TITLE) ?? books[0];
    await api.addToCart(authenticatedUser.session.userDetails.userId, book.bookId);

    await cartPage.goto();
    await cartPage.expectQuantity(book.title, 1);
    await cartPage.expectDecrementDisabled(book.title);

    await cartPage.incrementQuantity(book.title);
    await cartPage.expectQuantity(book.title, 2);
    await cartPage.expectCartBadgeCount(2);

    await cartPage.decrementQuantity(book.title);
    await cartPage.expectQuantity(book.title, 1);
    await cartPage.expectDecrementDisabled(book.title);
  });

  test("removes a single item and clears remaining cart items", async ({
    authenticatedUser,
    api,
    cartPage,
    page,
  }) => {
    const books = await api.getAllBooks();
    const first = books.find((b) => b.title === SEEDED_BOOK_TITLE) ?? books[0];
    const second =
      books.find((b) => b.title === SECOND_SEEDED_BOOK_TITLE) ?? books[1];
    const userId = authenticatedUser.session.userDetails.userId;

    await api.addToCart(userId, first.bookId);
    await api.addToCart(userId, second.bookId);

    await cartPage.goto();
    await expect(cartPage.cartRows).toHaveCount(2);

    await cartPage.removeItem(first.title);
    await cartPage.expectSnackbar("Book removed from cart");
    await expect(cartPage.rowForBook(first.title)).toHaveCount(0);
    await expect(cartPage.rowForBook(second.title)).toBeVisible();

    await cartPage.clearCart();
    await cartPage.expectSnackbar("Cart cleared");
    await cartPage.continueShoppingButton.click();
    await expect(page).toHaveURL(/\/$/);
  });
});
