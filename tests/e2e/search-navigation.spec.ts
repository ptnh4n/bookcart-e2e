import { expect, test } from "../../src/fixtures/test-fixtures";
import {
  CATEGORIES,
  SEEDED_BOOK_TITLE,
  SEEDED_SEARCH_TERM,
} from "../../src/utils/test-data";

test.describe("Product Search and Navigation", () => {
  test.beforeEach(async ({ homePage, page }) => {
    // Upstream BookService builds `${baseURL}/GetCategoriesList` where baseURL ends with `/`,
    // emitting `/api/book//GetCategoriesList` (404 on Kestrel). Normalize double slash so the
    // real backend serves categories cleanly while documenting the upstream defect in README.
    await page.route(/\/api\/book\/\//i, async (route) => {
      const normalizedUrl = route
        .request()
        .url()
        .replace(/\/api\/book\/\//i, "/api/book/");
      await route.continue({ url: normalizedUrl });
    });
    await homePage.goto();
  });

  test("displays seeded catalog and all categories", async ({ homePage }) => {
    const titles = await homePage.getVisibleBookTitles();
    expect(titles.length).toBeGreaterThan(0);

    for (const category of CATEGORIES) {
      await expect(
        homePage.categoryList.getByText(category, { exact: true }),
      ).toBeVisible();
    }
  });

  test("filters books by category and resets with All Categories", async ({
    api,
    homePage,
  }) => {
    const allBooks = await api.getAllBooks();
    const fantasyBooks = allBooks.filter(
      (b) => b.category.toLowerCase() === "fantasy",
    );
    expect(fantasyBooks.length).toBeGreaterThan(0);

    await homePage.selectCategory("Fantasy");
    await expect(homePage.bookCards).toHaveCount(fantasyBooks.length);

    await homePage.selectCategory("All Categories");
    await expect(homePage.bookCards).toHaveCount(allBooks.length);
  });

  test("searches books by title query and shows empty state for no matches", async ({
    homePage,
    page,
  }) => {
    await page.goto(
      `/search?item=${encodeURIComponent(SEEDED_SEARCH_TERM.toLowerCase())}`,
    );
    await expect(page).toHaveURL(/\/search\?item=harry%20potter$/i);

    const titles = await homePage.getVisibleBookTitles();
    expect(titles.length).toBeGreaterThan(0);
    for (const title of titles) {
      expect(title.toLowerCase()).toContain(SEEDED_SEARCH_TERM.toLowerCase());
    }

    await page.goto("/search?item=zzzz_no_such_book_999");
    await expect(homePage.emptyStateHeading).toBeVisible();
  });

  test("selects a book from search autocomplete suggestions", async ({
    homePage,
    page,
  }) => {
    await homePage.searchAndSelectSuggestion(
      "Philosopher",
      SEEDED_BOOK_TITLE,
    );
    await expect(page).toHaveURL(/\/search\?item=/);
    await expect(homePage.cardForBook(SEEDED_BOOK_TITLE)).toBeVisible();
  });

  test("navigates to Book Details page and verifies metadata", async ({
    api,
    homePage,
    bookDetailsPage,
  }) => {
    const books = await api.getAllBooks();
    const target = books.find((b) => b.title === SEEDED_BOOK_TITLE) ?? books[0];

    await homePage.openBookDetails(target.title);
    await bookDetailsPage.expectBookMetadata({
      title: target.title,
      author: target.author,
      category: target.category,
    });
    await expect(bookDetailsPage.coverImage).toBeVisible();
  });

  test("shows not-found page for unknown routes", async ({ page }) => {
    await page.goto("/this-route-does-not-exist");
    await expect(
      page.getByText("The resource you are looking for is not found."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Back to Home" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
