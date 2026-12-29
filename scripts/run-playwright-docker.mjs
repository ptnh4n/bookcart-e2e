import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const pwPkgPath = path.join(repoRoot, "node_modules", "@playwright", "test", "package.json");

if (!fs.existsSync(pwPkgPath)) {
  console.error("Playwright is not installed. Run `npm install` first.");
  process.exit(1);
}

const { version } = JSON.parse(fs.readFileSync(pwPkgPath, "utf8"));
const image = process.env.PLAYWRIGHT_IMAGE || `mcr.microsoft.com/playwright:v${version}-noble`;
const network = process.env.DOCKER_NETWORK || "bookcart-e2e_default";
const baseURL = process.env.BASE_URL || "http://bookcart-app:8080";
const extraArgs = process.argv.slice(2);

const dockerArgs = [
  "run",
  "--rm",
  "--ipc=host",
  "--network",
  network,
  "-v",
  `${repoRoot}:/work`,
  "-w",
  "/work",
  "-e",
  `BASE_URL=${baseURL}`,
  "-e",
  `CI=${process.env.CI || ""}`,
  "-e",
  `ENABLE_ADMIN_TESTS=${process.env.ENABLE_ADMIN_TESTS || "true"}`,
  image,
  "npx",
  "playwright",
  "test",
  ...extraArgs,
];

console.log(`Running Playwright v${version} in ${image} against ${baseURL} (network: ${network})`);
const result = spawnSync("docker", dockerArgs, { stdio: "inherit" });
process.exit(result.status ?? 1);
