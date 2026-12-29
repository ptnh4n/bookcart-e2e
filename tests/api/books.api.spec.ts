import { ENV } from "../../src/config/env";
import { expect, test } from "../../src/fixtures/test-fixtures";
import { CATEGORIES } from "../../src/utils/test-data";
import type { BookDto, CategoryDto } from "../../src/api/bookcart-api";

test.describe("Books API", () => {
  test("lists books and categories matching expected schema", async ({ api }) => {
    const booksRes = await api.getBooks();
    expect(booksRes.status()).toBe(200);
    const books = (await booksRes.json()) as BookDto[];
    expect(books.length).toBeGreaterThan(0);

    for (const book of books) {
      expect(book.bookId).toBeGreaterThan(0);
      expect(book.title.length).toBeGreaterThan(0);
      expect(book.author.length).toBeGreaterThan(0);
      expect(book.price).toBeGreaterThan(0);
      expect(book.category.length).toBeGreaterThan(0);
    }

    const categoriesRes = await api.getCategories();
    expect(categoriesRes.status()).toBe(200);
    const categories = (await categoriesRes.json()) as CategoryDto[];
    const categoryNames = categories.map((c) => c.categoryName);
    for (const expected of CATEGORIES) {
      expect(categoryNames).toContain(expected);
    }
  });

  test("retrieves a book by id and returns similar books", async ({ api }) => {
    const books = await api.getAllBooks();
    const first = books[0];

    const detailRes = await api.getBookById(first.bookId);
    expect(detailRes.status()).toBe(200);
    const detail = (await detailRes.json()) as BookDto;
    expect(detail.bookId).toBe(first.bookId);
    expect(detail.title).toBe(first.title);

    const similarRes = await api.getSimilarBooks(first.bookId);
    expect(similarRes.status()).toBe(200);
    const similar = (await similarRes.json()) as BookDto[];
    expect(Array.isArray(similar)).toBe(true);
  });

  test("returns 404 for a non-existent book id", async ({ api }) => {
    const res = await api.getBookById(999_999);
    expect(res.status()).toBe(404);
  });

  test("protects book mutations with Admin authorization", async ({
    api,
    registeredUser,
  }) => {
    const sample = {
      title: "Unauthorized Draft",
      author: "QA Bot",
      category: "Fiction",
      price: 199,
    };

    const unauthRes = await api.createBook(sample);
    expect(unauthRes.status()).toBe(401);

    const userRes = await api.createBook(sample, registeredUser.session.token);
    expect(userRes.status()).toBe(403);
  });

  test("supports full Admin CRUD lifecycle with cleanup", async ({ api }) => {
    test.skip(
      !ENV.enableAdminTests,
      "Admin mutation tests are disabled via ENABLE_ADMIN_TESTS=false",
    );

    const admin = await api.loginAndGetSession(
      ENV.adminUsername,
      ENV.adminPassword,
    );
    expect(admin.userDetails.userTypeName).toBe("Admin");

    const title = `QA API Book ${Date.now()}`;
    const createRes = await api.createBook(
      {
        title,
        author: "Automation Author",
        category: "Fiction",
        price: 349,
      },
      admin.token,
    );
    expect(createRes.status()).toBe(200);

    let createdBook: BookDto | undefined;
    try {
      const afterCreate = await api.getAllBooks();
      createdBook = afterCreate.find((b) => b.title === title);
      expect(createdBook).toBeDefined();

      const updatedTitle = `${title} Updated`;
      const updateRes = await api.updateBook(
        {
          ...createdBook!,
          title: updatedTitle,
          price: 399,
        },
        admin.token,
      );
      expect(updateRes.status()).toBe(200);

      const verifyRes = await api.getBookById(createdBook!.bookId);
      expect(verifyRes.status()).toBe(200);
      const verified = (await verifyRes.json()) as BookDto;
      expect(verified.title).toBe(updatedTitle);
      expect(verified.price).toBe(399);
    } finally {
      if (createdBook) {
        const deleteRes = await api.deleteBook(createdBook.bookId, admin.token);
        expect(deleteRes.status()).toBe(200);
      }
    }
  });
});

