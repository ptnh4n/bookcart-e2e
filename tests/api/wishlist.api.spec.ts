import { expect, test } from "../../src/fixtures/test-fixtures";
import type { BookDto } from "../../src/api/bookcart-api";

test.describe("Wishlist API", () => {
  test("requires authentication for toggle and clear operations", async ({
    api,
    registeredUser,
  }) => {
    const userId = registeredUser.session.userDetails.userId;
    const [book] = await api.getAllBooks();

    expect((await api.toggleWishlist(userId, book.bookId)).status()).toBe(401);
    expect((await api.clearWishlist(userId)).status()).toBe(401);
  });

  test("toggles and clears wishlist items for an authenticated user", async ({
    api,
    registeredUser,
  }) => {
    const { userDetails, token } = registeredUser.session;
    const [firstBook, secondBook] = await api.getAllBooks();

    const addRes = await api.toggleWishlist(
      userDetails.userId,
      firstBook.bookId,
      token,
    );
    expect(addRes.status()).toBe(200);
    let wishlist = (await addRes.json()) as BookDto[];
    expect(wishlist.map((b) => b.bookId)).toContain(firstBook.bookId);

    const removeRes = await api.toggleWishlist(
      userDetails.userId,
      firstBook.bookId,
      token,
    );
    expect(removeRes.status()).toBe(200);
    wishlist = (await removeRes.json()) as BookDto[];
    expect(wishlist.map((b) => b.bookId)).not.toContain(firstBook.bookId);

    await api.toggleWishlist(userDetails.userId, secondBook.bookId, token);
    const clearRes = await api.clearWishlist(userDetails.userId, token);
    expect(clearRes.status()).toBe(200);

    const getAfterClear = (await (
      await api.getWishlist(userDetails.userId)
    ).json()) as BookDto[];
    expect(getAfterClear).toHaveLength(0);
  });
});

