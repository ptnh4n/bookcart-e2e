# BookCart E2E & API Test Automation Suite — Design Document

**Date:** 2026-12-29
**Status:** Draft (pending builder check & user approval)
**Repository location:** `e:\tester\projects\bookcart-e2e` (will be pushed to public GitHub repo under `ptnh4n`, git commit author `ptnh4n <nhancybersec@gmail.com>`)
**Project page URL (for README):** Pending user input (placeholder in README until provided)

---

## 1. Intent and Why

This project implements a portfolio-grade end-to-end (E2E) and API automated QA test suite for the **BookCart** online bookstore, fulfilling the roadmap.sh *"Writing an end-to-end (e2e) test cases for an e-commerce app"* Advanced QA project and all four optional advanced challenges.

The live public demo (`https://bookcart.azurewebsites.net/`) currently fails DNS globally (`NXDOMAIN` from Azure's authoritative nameserver `ns1-224.azure-dns.com`), and the upstream repository (`AnkitSharma-007/BookCart`, MIT license) lists no official alternate mirror. To ensure reliable, deterministic, reproducible test execution both locally and in GitHub Actions CI—while staying strictly on BookCart—this project self-hosts the official BookCart application in Docker pinned to upstream commit `a395eeb645e4272a8dd930e9d6de962331701f06`, while keeping `BASE_URL` configurable via environment variable if the public site returns.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Cover all **4 core user journeys** in Playwright + TypeScript:
  1. **User authentication:** Login (valid/invalid credentials, logout, session persistence), user registration (happy path, username availability validation, duplicate/invalid/mismatched password validation).
  2. **Product search and navigation:** Finding books by title (search autocomplete/submit), filtering by category (`Biography`, `Fiction`, `Mystery`, `Fantasy`, `Romance`), navigating to book details (`/books/details/:id`), and price filter / not-found route handling.
  3. **Shopping cart management:** Adding books (from catalog and details page, guest vs. authenticated), incrementing and decrementing quantities, removing a single item, clearing the cart, empty cart state, and guest-to-authenticated cart merge behavior on login.
  4. **Checkout process:** Guarded checkout redirect when unauthenticated, form validation on shipping details, completing a purchase, verifying order creation and cart reset, and confirming the order appears in `/myorders`.
- Satisfy all **project constraints**:
  - Modern framework: Playwright + TypeScript (`@playwright/test`).
  - Meaningful assertions on URLs, visible UI elements/text/counts, and backend API responses (status codes and payload fields).
  - Resilient selector strategy: user-facing locators (`getByRole`, `getByLabel`, `getByPlaceholder`, `getByText`) verified directly against the rendered BookCart DOM / Angular templates; no fragile long XPaths or generated CSS classes.
  - Smart lifecycle hooks & fixtures: `beforeAll` / `beforeEach` / `afterEach` / `afterAll` plus custom Playwright fixtures for Page Objects, API clients, and isolated test users to avoid duplication.
  - Flakiness prevention: zero fixed sleeps (`waitForTimeout`, `sleep`); use Playwright web-first assertions, auto-waiting, and `waitForResponse` / API readiness probes.
  - Test independence & cleanup: each test creates or resets its own state (unique usernames respecting `varchar(20)` limit, cart clearing/API setup-teardown) so tests pass independently and in any order.
  - Reporting: Playwright native HTML reporter (`playwright-report/`) with trace/screenshot/video on failure/retry, plus downloadable CI artifacts.
- Deliver all **4 optional advanced challenges**:
  1. **CI/CD Integration:** GitHub Actions workflow running on every `push` (and `pull_request` + `workflow_dispatch`), bringing up Dockerized BookCart, running API + E2E cross-browser + visual regression checks, and uploading HTML report artifacts.
  2. **API Testing:** Dedicated Playwright API test project validating BookCart backend endpoints directly (`/api/Login`, `/api/User`, `/api/Book`, `/api/ShoppingCart`, `/api/CheckOut`, `/api/Order`, `/api/Wishlist`), including auth enforcement (`401`/`403`) and negative cases.
  3. **Cross-browser Testing:** Configured Playwright projects for **Chromium**, **Firefox**, and **WebKit**.
  4. **Visual Testing:** Visual regression snapshot tests (`toHaveScreenshot`) on key stable views (home/catalog, book details, login, cart), executed deterministically against Linux font rendering so baselines match between local runs (via official Playwright Linux Docker image or documented Linux command) and GitHub Actions `ubuntu-latest`.
- Publish a clean, well-documented **public GitHub repository** under `ptnh4n` with `README.md` covering setup, Docker startup, test execution, report viewing, snapshot updates, design decisions, upstream MIT attribution, and the project page URL.

### Non-Goals
- Modifying upstream BookCart application features, fixing BookCart security bugs (e.g., plaintext passwords in `UserMaster`), or adding test-only hacks to the app source.
- Vendoring the BookCart ASP.NET / Angular source code into this repository.
- Load/performance testing or full OWASP security penetration testing.
- Allure Report integration (the user explicitly chose Playwright's native HTML reporter).

### Anti-Goals (would make the submission a failure even if tests "pass")
- Fixed waits (`waitForTimeout` or arbitrary sleeps) or swallowed assertion errors.
- Shared mutable user accounts/carts across parallel tests causing order-dependent failures.
- Brittle selectors tied to Angular Material internal generated IDs/classes or deep XPaths.
- Visual regression baselines generated on Windows that constantly fail on Linux CI.
- Leaving dummy/unverified API endpoints or guessed UI labels that fail when run against the real container.
- Pushing secrets, personal credentials, or build artifacts (`node_modules/`, `playwright-report/`, `test-results/`) to Git.

---

## 3. Constraints and Verified Upstream Facts

Verified directly from `AnkitSharma-007/BookCart` at commit `a395eeb645e4272a8dd930e9d6de962331701f06` (default branch `master`, MIT license):
- **Runtime stack:** ASP.NET Core **9.0** (`net9.0` in `BookCart.csproj`) + **Angular 20.1** (`ClientApp/package.json`) with NgRx 19 + **SQL Server**.
- **Single-container app serving:** `dotnet publish` triggers Angular production build (`PublishRunWebpack`) and copies `dist/**` into `wwwroot/`. `Program.cs` serves static files, SPA fallback (`index.html`), REST controllers, and Swagger (`/swagger/v1/swagger.json`, `/swagger`).
- **Database schema (`DBScript/BookDB.txt`):**
  - Line 1 contains a `Scaffold-DbContext ...` command (must be stripped before executing SQL).
  - Seeds 5 categories (`Biography`, `Fiction`, `Mystery`, `Fantasy`, `Romance`), 2 user types (`Admin`, `User`), and 1 admin user (`adminuser` / `qwerty`, `UserTypeID = 1`).
  - Contains **no book seed rows**, even though `BookCart/wwwroot/Upload/` contains 50 cover images (including Harry Potter `HP1`–`HP7`, `Slayer`, and `Default_image.jpg`).
  - Column length limits: `FirstName varchar(20)`, `LastName varchar(20)`, `Username varchar(20)`, `Password varchar(40)`, `Gender varchar(6)`, `Category varchar(20)`, `OrderId varchar(20)`.
- **Observed HTTP/HTTPS detail:** `Program.cs` calls `app.UseHttpsRedirection()` and `UseHsts()` (outside Development). Inside Docker, running HTTP-only on `ASPNETCORE_URLS=http://+:8080` with `ASPNETCORE_ENVIRONMENT=Development` avoids HSTS/HTTPS redirect loops and self-signed certificate issues in Playwright and API clients. (To be verified when building the container.)
- **Environment variables override `appsettings.json`:** `ConnectionStrings__DefaultConnection`, `Jwt__SecretKey`, `Jwt__Issuer`, `Jwt__Audience` (generated/passed strictly for the isolated local/CI test container; never hardcoded production secrets).
- **Angular routes (`app.routes.ts`):** `/`, `/filter`, `/search`, `/login`, `/register`, `/books/details/:id`, `/shopping-cart`, `/checkout` (`AuthGuard`), `/myorders` (`AuthGuard`), `/wishlist` (`AuthGuard`), `/admin/books` (`AdminAuthGuard`), `**` (Not Found).
- **API controllers:** `LoginController`, `UserController`, `BookController`, `ShoppingCartController`, `CheckOutController`, `OrderController`, `WishlistController`.
- **Host environment:** Windows, Node.js `v24.15.0`, npm `11.12.1`, Git `2.53.0`, Docker Desktop `29.4.3` installed (currently stopped; must be running for local stack verification), `gh` `2.103.3` authenticated as `ptnh4n`.
- **No hardcoded credentials in committed files (Design Call):** `docker-compose.yml` requires `${MSSQL_SA_PASSWORD:?...}` and `${JWT_SECRET_KEY:?...}` (no fallback literals in git). Local runs use a gitignored `docker/.env` (created from `docker/.env.example`), and GitHub Actions generates ephemeral masked random values per job so public forks/PRs work without configuring static GitHub Secrets.
- **Visual regression parity (Design Call):** Both local Docker visual runs (`npm run test:visual:docker` / `npm run test:visual:update:docker`) and GitHub Actions CI run the `visual` project inside the **exact same pinned `mcr.microsoft.com/playwright:v<ver>-noble` container image** attached to the Compose Docker network (rather than relying on `ubuntu-latest` host fonts). Use a small `maxDiffPixelRatio: 0.005` only for minor sub-pixel anti-aliasing.
- **Upstream defects & contract mismatches (Design Call):** Do not modify upstream BookCart. Where the pinned commit (`a395eeb6...`) deviates from ideal security/REST behavior (for example, if `ShoppingCartController` CRUD routes omit `[Authorize]` or return non-standard status codes), tests assert the **actual contract** of the pinned commit so CI stays green and honest, and document every upstream defect explicitly in code comments and a *"Known Upstream Quirks"* section in `README.md`.
- **`BASE_URL` portability boundary (Design Call):** The primary target is our seeded Docker stack (`http://localhost:8080`, or `http://bookcart-app:8080` inside the Docker network). Tests dynamically fetch existing book IDs from `/api/Book` where practical so the suite is resilient to ID shifts, while gating admin catalog mutations behind `ENABLE_ADMIN_TESTS` (default `true` on local/CI) and keeping `visual` baselines tied to our deterministic seeded catalog.

---

## 4. Approaches Considered

| Approach | Description | Trade-offs | Decision |
| --- | --- | --- | --- |
| **A. QA-only repo + Docker builds upstream BookCart at pinned SHA** | Keep the repo focused on Playwright tests, POM, fixtures, CI, and a thin `docker/` folder (`docker-compose.yml`, multi-stage `Dockerfile.bookcart` cloning commit `a395eeb645e4272a8dd930e9d6de962331701f06`, SQL Server init/seed script). | Clean, easy-to-review QA portfolio repo with reproducible builds and minimal third-party bloat; slower first Docker build, fast after caching. Requires internet access on first build. | **Selected** |
| **B. Monorepo vendoring BookCart source (`app/`)** | Copy the entire ASP.NET + Angular source code into this repo next to `tests/`. | Self-contained even if upstream is deleted, but buries QA work under thousands of lines of third-party app code during portfolio review. | Rejected |
| **C. Prebuilt Docker image in GHCR** | Build and publish the image once to `ghcr.io/ptnh4n/...` and pull in local/CI runs. | Fastest CI startup, but adds image-release maintenance and hides the build setup behind an extra registry artifact. | Rejected |

---

## 5. High-Level Architecture (Decisions Made)

### Repository Structure
```text
bookcart-e2e/
├── docker/
│   ├── Dockerfile.bookcart        # Multi-stage: Node + .NET 9 SDK builds pinned BookCart commit -> ASP.NET 9 runtime
│   ├── docker-compose.yml         # SQL Server 2022 + db-init one-shot + bookcart-app (http://localhost:8080)
│   └── db/
│       ├── init.sql               # Clean DDL from BookDB.txt + deterministic book catalog seed (all 5 categories)
│       └── init.sh                # Polls SQL Server readiness via sqlcmd, runs init.sql idempotently
├── src/
│   ├── config/
│   │   └── env.ts                 # Centralized BASE_URL, API_BASE_URL, seeded account config, timeouts
│   ├── fixtures/
│   │   └── test-fixtures.ts       # Custom Playwright fixtures (POMs, API client, fresh registered user helper)
│   ├── api/
│   │   └── bookcart-api.ts        # Typed APIRequestContext wrapper for auth, users, books, cart, checkout, orders, wishlist
│   ├── pages/
│   │   ├── base.page.ts           # Shared header/nav-bar actions (search, login link, cart badge, user menu/logout)
│   │   ├── home.page.ts           # Catalog grid, category filter, price filter, add-to-cart, book navigation
│   │   ├── book-details.page.ts   # Book metadata, add-to-cart, wishlist toggle, similar books
│   │   ├── login.page.ts          # Login form, validation errors, link to register
│   │   ├── register.page.ts       # Registration form, gender radio, password rules, availability error
│   │   ├── cart.page.ts           # Cart line items, +/- quantity, remove, clear cart, subtotal/total, checkout button
│   │   ├── checkout.page.ts       # Shipping form, order summary, place order / cancel
│   │   └── orders.page.ts         # My Orders table, expandable order details, search/filter
│   └── utils/
│       └── test-data.ts           # Short unique username generator (<= 20 chars), valid checkout address factory
├── tests/
│   ├── api/
│   │   ├── auth-user.api.spec.ts
│   │   ├── books.api.spec.ts
│   │   ├── cart-checkout-orders.api.spec.ts
│   │   └── wishlist.api.spec.ts
│   ├── e2e/
│   │   ├── auth.spec.ts
│   │   ├── search-navigation.spec.ts
│   │   ├── cart.spec.ts
│   │   └── checkout.spec.ts
│   └── visual/
│       ├── visual.spec.ts
│       └── visual.spec.ts-snapshots/  # Linux-rendered baseline PNGs
├── .github/
│   └── workflows/
│       └── e2e.yml                # Runs on push, pull_request, workflow_dispatch
├── docs/
│   └── superpowers/specs/
│       └── 2026-12-29-bookcart-e2e-design.md
├── .env.example
├── .gitignore
├── package.json
├── playwright.config.ts
├── tsconfig.json
└── README.md
```

### Key Technical Decisions
1. **Database seeding & determinism:**
   - `docker/db/init.sql` creates `BookDB` if missing, creates all 10 tables matching `BookDB.txt`, seeds the 5 categories, 2 user types, the upstream admin user (`adminuser`), and **~12–15 deterministic books** spanning all 5 categories (`Biography`, `Fiction`, `Mystery`, `Fantasy`, `Romance`) using **real cover image filenames** from `BookCart/wwwroot/Upload/` so every cover loads cleanly with HTTP 200 and visual tests are deterministic.
   - `init.sql` is **idempotent** (guarded by existence checks) so container restarts never duplicate rows.
   - A `db-init` service runs once via `mcr.microsoft.com/mssql-tools` (or `sqlcmd` inside a SQL Server image container) after `sqlserver` passes its healthcheck; `bookcart-app` starts after `db-init` completes successfully.
2. **Test isolation & data hygiene:**
   - Each test that mutates user/cart/order state uses a **fresh uniquely named user** (`<= 20` chars, e.g., `qa_<random/counter>`) created via API (`POST /api/User`) inside fixtures/hooks (except the registration UI tests, which register via the UI form).
   - E2E tests that test cart or checkout do not depend on prior tests; `afterEach` clears any remaining server-side cart when appropriate via `DELETE /api/ShoppingCart/{userId}`.
   - Read-only/admin API mutation tests (creating/updating/deleting a book as admin) run inside `afterEach`/`try...finally` cleanup so the seeded catalog stays unchanged for visual and catalog tests!
   - Parallel workers stay safe because every mutating test owns its own user (and the admin book CRUD API test runs sequentially or restores catalog cleanly; safer to isolate or keep admin CRUD in a dedicated test or `serial` block).
3. **Playwright projects (`playwright.config.ts`):**
   - `api`: runs `tests/api/**/*.spec.ts` (no browser needed, fast).
   - `chromium`, `firefox`, `webkit`: run `tests/e2e/**/*.spec.ts` across all 3 engines.
   - `visual`: runs `tests/visual/**/*.spec.ts` on **Chromium** (`1280x720`, animations disabled, deterministic seeded data, dynamic timestamps/order IDs avoided or masked) so baselines stay stable and maintainable without 3× pixel-diff noise across engines.
   - Wait: `playwright.config.ts` configures `reporter: [['html', { open: 'never' }], ['list']]` (plus `github` reporter when `process.env.CI` is set), `trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`, `retries: process.env.CI ? 1 : 0` (to stay honest about flakiness while capturing CI diagnostics).
   - Visual snapshot **OS parity (Design Call):** Both local runs (`npm run test:visual:docker`, `npm run test:visual:update:docker`) and GitHub Actions execute `visual` inside the exact pinned `mcr.microsoft.com/playwright:v<ver>-noble` Docker image connected to the Compose network, matching browser/font/FreeType rendering identically (`maxDiffPixelRatio: 0.005`).
4. **GitHub Actions CI (`.github/workflows/e2e.yml`):**
   - Triggers on `push`, `pull_request`, and `workflow_dispatch`.
   - Generates ephemeral masked values for `MSSQL_SA_PASSWORD` and `JWT_SECRET_KEY` (no static secrets needed; works cleanly on forks and PRs).
   - Builds/starts `docker compose -f docker/docker-compose.yml up -d --build --wait` (with Docker layer caching), verifies `/api/Book` returns HTTP 200.
   - Runs **one job** executing Playwright inside `mcr.microsoft.com/playwright:v<ver>-noble` on the Compose Docker network (eliminating duplicate SQL Server startups and separate browser downloads, and guaranteeing exact visual-snapshot parity with local Docker runs):
     - `api` project
     - `chromium`, `firefox`, `webkit` E2E projects
     - `visual` project
   - Always uploads `playwright-report/` and `test-results/` as workflow artifacts (`if: always()`), prints container logs on failure, and tears down Compose (`docker compose down -v`).
   - Uses `actions/checkout` and `actions/setup-node` (or container-only execution) with pinned major versions.
5. **Security & hygiene:**
   - No credential literals committed in git (`docker-compose.yml` uses required `${MSSQL_SA_PASSWORD:?...}` and `${JWT_SECRET_KEY:?...}` variables). Provide `docker/.env.example` with placeholder values; local dev uses gitignored `docker/.env`; CI generates ephemeral masked random values per run.
   - `.gitignore` excludes `node_modules/`, `playwright-report/`, `test-results/`, `blob-report/`, `.env`, `docker/.env`, `.DS_Store`.
   - `README.md` credits `AnkitSharma-007/BookCart` under MIT license, includes a *"Known Upstream Quirks"* section documenting any pinned-commit bugs observed, and notes the `bookcart.azurewebsites.net` NXDOMAIN finding + how to override `BASE_URL` / `ENABLE_ADMIN_TESTS`.
   - Git author set repo-locally: `ptnh4n` / `nhancybersec@gmail.com`.

---

## 6. Left to the Builder

- Exact list of 12–15 seeded book titles/authors/prices/cover filenames (must cover all 5 categories, include predictable search keywords like `"Harry Potter"`, and reference existing files under `BookCart/wwwroot/Upload/`).
- Exact Playwright locator strings, finalized only after running the container and inspecting the live rendered Angular 20 DOM + Swagger `/swagger/v1/swagger.json` (plus remaining upstream controllers/templates where needed).
- Exact `@playwright/test` and TypeScript package versions (latest compatible stable versions at install time; keep `Dockerfile` / Playwright Linux Docker tag aligned with installed `@playwright/test` version).
- Exact test case decomposition inside each spec file, including negative edge cases (e.g., empty login, invalid credentials, duplicate username, mismatched confirm password, invalid/empty checkout form, unauthorized API access returning `401`/`403`, non-existent book ID returning `404`).
- Exact `docker-compose.yml` port binding (`8080` default, configurable via `BOOKCART_PORT` env var) and SQL Server healthcheck retry intervals.
- Whether `npm run test:all` runs API + E2E + visual together, alongside targeted scripts (`test:api`, `test:e2e`, `test:chromium`, `test:firefox`, `test:webkit`, `test:visual`, `test:visual:docker`, `test:visual:update:docker`, `report`).

---

## 7. Open Item Before Pushing

- **Project page URL:** The roadmap.sh project page URL from the *Start Building* modal has not been pasted yet. Confirm it before final `README.md` update and push to GitHub.
- **Docker Desktop:** Must be started on the host machine to build/run the stack locally and generate/verify the Linux visual regression baselines.
- **Public GitHub repo name:** Default proposal is `ptnh4n/bookcart-e2e` (public).

