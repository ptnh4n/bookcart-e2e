# BookCart E2E & API Test Automation Suite

Automated end-to-end (E2E), API, cross-browser, and visual regression test suite for the **BookCart** online bookstore built with **Playwright** and **TypeScript**.

- **Project page URL:** _TBD — replace with the exact roadmap.sh project page URL copied from the Start Building dialog_
- **Target application:** Self-hosted [AnkitSharma-007/BookCart](https://github.com/AnkitSharma-007/BookCart) (pinned commit `a395eeb645e4272a8dd930e9d6de962331701f06`, MIT License)
- **Why Dockerized?** The brief's public URL (`https://bookcart.azurewebsites.net/`) returned `NXDOMAIN` from Azure's authoritative DNS (`ns1-224.azure-dns.com`) during setup, and the upstream repo lists no official mirror. Self-hosting BookCart in Docker provides a reproducible, deterministic environment with real SQL Server persistence, while keeping `BASE_URL` configurable if the live site returns.

---

## Requirements & Advanced Challenges Coverage

### Core Requirements
| Area | Spec File | Highlights |
| --- | --- | --- |
| User Authentication | `tests/e2e/auth.spec.ts` | Registration (happy path, async username availability check, password complexity & mismatch validation), valid/invalid login, session persistence across reload, logout |
| Product Search & Navigation | `tests/e2e/search-navigation.spec.ts` | Catalog loading, category filtering (`Biography`, `Fiction`, `Mystery`, `Fantasy`, `Romance`) & reset, Enter search, autocomplete search, empty search state, Book Details metadata, 404 route handling |
| Shopping Cart Management | `tests/e2e/cart.spec.ts` | Guest & authenticated add-to-cart (catalog & details page), increment/decrement quantities, minimum qty disabled guard, single-item removal, clear cart & empty state |
| Checkout Process | `tests/e2e/checkout.spec.ts` | `AuthGuard` redirect to `/login?returnUrl=...`, required field & 6-digit pincode validation, Order Summary verification, completing purchase, verifying order in `/myorders`, confirming cart reset, Cancel flow |

### Optional Advanced Challenges
| Challenge | Implementation |
| --- | --- |
| **CI/CD Integration** | `.github/workflows/e2e.yml` spins up Dockerized BookCart with ephemeral masked credentials, runs all Playwright projects inside the pinned Linux Playwright Docker image, uploads HTML reports & traces as artifacts, and tears down the stack |
| **API Testing** | `tests/api/*.api.spec.ts` tests `/api/Login`, `/api/User`, `/api/Book` (including Admin CRUD & `401`/`403`/`404`), `/api/ShoppingCart` (including `SetShoppingCart` merge), `/api/CheckOut`, `/api/Order`, and `/api/Wishlist` directly via Playwright's `APIRequestContext` |
| **Cross-Browser Testing** | Configured projects in `playwright.config.ts` for **Chromium**, **Firefox**, and **WebKit** |
| **Visual Regression Testing** | `tests/visual/visual.spec.ts` snapshots Home catalog, Login, Book Details, and Empty Cart at `1280x720` with disabled animations, masked external Swagger favicon, and OS/font parity via `mcr.microsoft.com/playwright:v<ver>-noble` |

---

## Architecture & Best Practices

- **Page Object Model (`src/pages/`):** `BasePage`, `HomePage`, `BookDetailsPage`, `LoginPage`, `RegisterPage`, `CartPage`, `CheckoutPage`, and `OrdersPage`.
- **Typed API Client (`src/api/bookcart-api.ts`):** Reusable wrapper shared by API tests, setup fixtures, and teardown cleanup.
- **Custom Fixtures & Lifecycle Hooks (`src/fixtures/test-fixtures.ts`):** `beforeEach` hooks eliminate duplication, `registeredUser` creates an isolated user (`<= 20` chars per `UserMaster.Username varchar(20)`) and clears cart/wishlist on teardown, and `authenticatedUser` seeds the JWT into `localStorage` for fast authenticated UI setup.
- **Resilient Selectors:** User-facing locators (`getByRole`, `getByPlaceholder`, `getByText`) scoped to meaningful containers—no long XPaths or brittle generated CSS classes.
- **Flakiness Prevention:** Zero fixed sleeps in tests (`waitForTimeout` is never used). Tests rely on web-first assertions, `waitForResponse`, `expect.poll`, and image load checks.
- **Reporting:** Native Playwright HTML reporter (`playwright-report/`) with `trace: "retain-on-failure"`, `screenshot: "only-on-failure"`, and `video: "retain-on-failure"`.

---

## Getting Started

### Prerequisites
- **Node.js** 20+ (tested with Node 22/24) and npm
- **Docker Desktop** (or Docker Engine with Compose v2)

### 1. Install dependencies
```bash
npm install
npx playwright install chromium firefox webkit
```

### 2. Configure local environment files
Create `docker/.env` from the template (never commit `docker/.env`):
```bash
cp docker/.env.example docker/.env
```
Edit `docker/.env` and set strong local-only values for:
- `MSSQL_SA_PASSWORD` (8+ chars with upper, lower, digit, and symbol)
- `JWT_SECRET_KEY` (32+ characters)
- `BOOKCART_PORT` (default `8080`)

Optional: copy `.env.example` to `.env` if you want to override `BASE_URL` or `ENABLE_ADMIN_TESTS`.

### 3. Start Dockerized BookCart
```bash
npm run stack:up
```
This builds the pinned upstream BookCart container (ASP.NET Core 9 + Angular 20), starts SQL Server 2022, initializes `BookDB`, and seeds 5 categories, the upstream admin user (`adminuser`), and 15 deterministic books referencing upstream cover assets.

Once ready:
- App UI: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger/index.html`

### 4. Run the tests
```bash
npm run typecheck       # TypeScript strict check
npm run test:api        # Direct backend API tests
npm run test:chromium   # E2E tests on Chromium
npm run test:firefox    # E2E tests on Firefox
npm run test:webkit     # E2E tests on WebKit
npm run test:e2e        # All E2E tests across all 3 browsers
npm run test:all        # Everything (API + Cross-browser E2E + Visual)
```

### 5. Visual Regression Testing (Linux container parity)
To ensure pixel-identical font rendering with GitHub Actions CI, run visual tests inside the matching official Playwright Linux container:
```bash
npm run test:visual:docker
npm run test:visual:update:docker   # Generate/update Linux PNG baselines
```
Baselines live under `tests/visual/visual.spec.ts-snapshots/`.

### 6. View the HTML Report
```bash
npm run report
```

### 7. Tear down the Docker stack
```bash
npm run stack:down
```

---

## Targeting an External Instance

To point the suite at another running BookCart instance (for example, if `https://bookcart.azurewebsites.net/` returns online):
```bash
BASE_URL=https://bookcart.azurewebsites.net ENABLE_ADMIN_TESTS=false npm run test:e2e
```
Note: Visual baselines are tied to the deterministic 15-book Docker seed catalog.

---

## Known Upstream Quirks (Pinned Commit `a395eeb6...`)

Without modifying upstream BookCart, the following behaviors exist in the source and are accounted for in tests:
1. **`UserController.Post` does not `await` `RegisterUser`:** Returns `200 OK` immediately before `SaveChangesAsync()` finishes, allowing the scoped EF Core `BookDBContext` to be disposed and dropping registrations under load (observed in CI as `401` on subsequent login). `BookCartApi.registerAndLogin()` checks `validateUserName` and retries `POST /api/User` only if the user was not persisted, and the UI registration test annotates occurrences transparently.
2. **`ShoppingCartController` CRUD routes omit `[Authorize]`:** Only `SetShoppingCart` enforces JWT auth; `GET/POST/PUT/DELETE /api/ShoppingCart/{userId}` accept anonymous calls (by design for guest temp user IDs in `localStorage`).
3. **`ShoppingCartController.Put` (`DeleteOneCartItem`) stops at `0` rather than deleting the row:** The Angular UI disables the decrement button when quantity `< 2`.
4. **UI login does not call `SetShoppingCart`:** Guest-to-authenticated cart merging is implemented in the backend API (`GET /api/ShoppingCart/SetShoppingCart/{oldUserId}/{newUserId}`) and covered in `tests/api/cart-checkout-orders.api.spec.ts`, but Angular 20's `AuthEffects` does not invoke it on login.
5. **Async username validator debounce (~2s):** `CustomValidationService.userNameValidator` applies both `setTimeout(..., 1000)` and `debounceTime(1000)` before calling `/api/User/validateUserName/{userName}`. `RegisterPage` waits dynamically via `waitForResponse`.
6. **Hardcoded Gemini placeholder in `BookSummaryComponent`:** Uses `"YOUR_API_KEY"`, so tests do not invoke AI book summary generation.
7. **Swagger navbar icon loads externally:** Masked in visual regression snapshots so external CDN availability cannot cause false diffs.
8. **Outdated upstream README & `DBScript/BookDB.txt`:** Upstream actually runs `.NET 9.0` + `Angular 20.1`, line 1 of `BookDB.txt` is a `Scaffold-DbContext` command, and `BookDB.txt` ships no book rows—handled in `docker/Dockerfile.bookcart` and `docker/db/init.sql`.
9. **Column length constraints:** `UserMaster.Username`, `FirstName`, and `LastName` are `varchar(20)`; `generateUniqueUsername()` caps generated names at 20 characters.
10. **Angular 20 / NgRx 19 peer dependency conflict:** Upstream `ClientApp/package.json` pairs `@angular/core@^20.1.2` with `@ngrx/effects@^19.0.0`, causing plain `npm install` to fail with `ERESOLVE`. `docker/Dockerfile.bookcart` installs Angular dependencies with `--legacy-peer-deps` and overrides `PublishRunWebpack` to preserve `dist/browser/` paths.
11. **Double-slash API URLs in Angular `BookService`:** `baseURL = "/api/book/"` is concatenated with `"/GetCategoriesList"` and `"/GetSimilarBooks/{id}"`, producing `/api/book//GetCategoriesList` which returns `404` on Kestrel (ASP.NET Core does not collapse `//` in routes). `tests/e2e/search-navigation.spec.ts` normalizes `/api/book//` via `page.route` (still hitting the real backend) so category filtering can be verified end-to-end.
12. **Search `<form>` native submit on Enter in Chromium:** `search.component.html` binds `(keydown.enter)="searchBooks()"` inside a `<form>` without preventing default submission, causing Chromium to reload `/` on Enter. Autocomplete selection works across all three browsers; search result and empty-state rendering are covered via direct `/search?item=...` navigation alongside autocomplete tests.

---

## Credits & License

The test suite automates [AnkitSharma-007/BookCart](https://github.com/AnkitSharma-007/BookCart), licensed under the MIT License by Ankit Sharma. No upstream application source files are vendored in this repository.

