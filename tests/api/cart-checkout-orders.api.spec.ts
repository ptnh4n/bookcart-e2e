import { expect, test } from "../../src/fixtures/test-fixtures";
import type { CartItemDto, OrderDto } from "../../src/api/bookcart-api";

test.describe("Shopping Cart, Checkout & Orders API", () => {
  test("manages cart CRUD lifecycle (add, increment, decrement, remove, clear)", async ({
    api,
    registeredUser,
  }) => {
    const userId = registeredUser.session.userDetails.userId;
    const books = await api.getAllBooks();
    const [firstBook, secondBook] = books;

    const add1 = await api.addToCart(userId, firstBook.bookId);
    expect(add1.status()).toBe(200);
    let items = (await add1.json()) as CartItemDto[];
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(1);

    const addAgain = await api.addToCart(userId, firstBook.bookId);
    expect(addAgain.status()).toBe(200);
    items = (await addAgain.json()) as CartItemDto[];
    expect(items[0].quantity).toBe(2);

    const dec = await api.decrementCartItem(userId, firstBook.bookId);
    expect(dec.status()).toBe(200);
    items = (await dec.json()) as CartItemDto[];
    expect(items[0].quantity).toBe(1);

    await api.addToCart(userId, secondBook.bookId);
    const removeFirst = await api.removeCartItem(userId, firstBook.bookId);
    expect(removeFirst.status()).toBe(200);
    items = (await removeFirst.json()) as CartItemDto[];
    expect(items).toHaveLength(1);
    expect(items[0].book.bookId).toBe(secondBook.bookId);

    const clearRes = await api.clearCart(userId);
    expect(clearRes.status()).toBe(200);
    const afterClear = (await (await api.getCart(userId)).json()) as CartItemDto[];
    expect(afterClear).toHaveLength(0);
  });

  test("enforces auth on checkout, orders, and cart merge endpoints", async ({
    api,
    registeredUser,
  }) => {
    const userId = registeredUser.session.userDetails.userId;

    expect((await api.mergeCart(99991, userId)).status()).toBe(401);
    expect((await api.checkout(userId, [], 0)).status()).toBe(401);
    expect((await api.getOrders(userId)).status()).toBe(401);
  });

  test("merges a guest cart into an authenticated user cart via SetShoppingCart", async ({
    api,
    registeredUser,
  }) => {
    const { userDetails, token } = registeredUser.session;
    const tempUserId = 800_000 + Math.floor(Math.random() * 100_000);
    const [firstBook] = await api.getAllBooks();

    try {
      await api.addToCart(tempUserId, firstBook.bookId);
      const mergeRes = await api.mergeCart(
        tempUserId,
        userDetails.userId,
        token,
      );
      expect(mergeRes.status()).toBe(200);
      expect(await mergeRes.json()).toBeGreaterThanOrEqual(1);

      const cartItems = (await (
        await api.getCart(userDetails.userId)
      ).json()) as CartItemDto[];
      expect(
        cartItems.some((item) => item.book.bookId === firstBook.bookId),
      ).toBe(true);
    } finally {
      await api.clearCart(tempUserId);
    }
  });

  test("creates an order on checkout and returns it from Orders API", async ({
    api,
    registeredUser,
  }) => {
    const { userDetails, token } = registeredUser.session;
    const [book] = await api.getAllBooks();

    const addRes = await api.addToCart(userDetails.userId, book.bookId);
    const cartItems = (await addRes.json()) as CartItemDto[];
    const total = cartItems.reduce(
      (sum, item) => sum + item.book.price * item.quantity,
      0,
    );

    const checkoutRes = await api.checkout(
      userDetails.userId,
      cartItems,
      total,
      token,
    );
    expect(checkoutRes.status()).toBe(200);

    const ordersRes = await api.getOrders(userDetails.userId, token);
    expect(ordersRes.status()).toBe(200);
    const orders = (await ordersRes.json()) as OrderDto[];
    expect(orders.length).toBe(1);
    expect(orders[0].cartTotal).toBeCloseTo(total, 2);
    expect(orders[0].orderDetails[0].book.bookId).toBe(book.bookId);
  });
});

