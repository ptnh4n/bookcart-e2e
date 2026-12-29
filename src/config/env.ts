export const ENV = {
  baseURL: process.env.BASE_URL ?? "http://localhost:8080",
  enableAdminTests: (process.env.ENABLE_ADMIN_TESTS ?? "true").toLowerCase() !== "false",
  adminUsername: process.env.ADMIN_USERNAME ?? "adminuser",
  adminPassword: process.env.ADMIN_PASSWORD ?? "qwerty",
} as const;

